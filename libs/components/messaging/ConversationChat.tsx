import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Alert, Avatar, Button, CircularProgress, TextField } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SendIcon from '@mui/icons-material/Send';
import { useApolloClient, useMutation, useQuery, useReactiveVar } from '@apollo/client';
import { useTranslation } from 'next-i18next';
import toast from 'react-hot-toast';
import { socketVar } from '../../../apollo/store';
import {
	GET_MESSAGES,
	GET_MESSAGING_MEMBER,
	GET_UNREAD_MESSAGE_COUNT,
	MARK_MESSAGES_READ,
	SEND_MESSAGE,
} from '../../../apollo/user/messaging';
import {
	Conversation,
	Message,
	Messages,
	MessagesInquiry,
	MessagingSocketEvent,
	MessagingMember,
	SendMessageInput,
	MarkMessagesReadInput,
} from '../../types/messaging/messaging';
import { MessageStatus } from '../../enums/message.enum';
import { Direction } from '../../enums/common.enum';
import { MemberType } from '../../enums/member.enum';
import { packageImageUrl } from '../travelPackage/TravelPackageCard';

export default function ConversationChat({
	conversationId,
	conversation,
	userId,
	refreshConversations,
}: {
	conversationId: string;
	conversation?: Conversation;
	userId: string;
	refreshConversations: () => void;
}) {
	const { t, i18n } = useTranslation('common');
	const client = useApolloClient();
	const socket = useReactiveVar(socketVar);
	const [items, setItems] = useState<Message[]>([]);
	const [draft, setDraft] = useState('');
	const [olderLoading, setOlderLoading] = useState(false);
	const olderPage = useRef(1);
	const listRef = useRef<HTMLDivElement>(null);
	const nearBottom = useRef(true);
	const opened = useRef(false);
	const reading = useRef(false);
	const readAgain = useRef(false);
	const submitting = useRef(false);
	const latestRead = useRef<{ readerId: string; readAt: string } | null>(null);
	const inquiry: MessagesInquiry = {
		page: 1,
		limit: 50,
		sort: 'createdAt',
		direction: Direction.DESC,
		search: { conversationId },
	};
	const { data, loading, error, refetch } = useQuery<{ getMessages: Messages }, { input: MessagesInquiry }>(
		GET_MESSAGES,
		{ variables: { input: inquiry }, fetchPolicy: 'network-only', context: { suppressErrorAlert: true } },
	);
	const [send, { loading: sending }] = useMutation<{ sendMessage: Message }, { input: SendMessageInput }>(
		SEND_MESSAGE,
		{ context: { suppressErrorAlert: true } },
	);
	const [read] = useMutation<{ markMessagesRead: number }, { input: MarkMessagesReadInput }>(MARK_MESSAGES_READ, {
		context: { suppressErrorAlert: true },
		refetchQueries: [GET_UNREAD_MESSAGE_COUNT],
	});
	const merge = useCallback((messages: Message[]) => {
		setItems((previous) => {
			const byId = new Map(previous.map((message) => [message._id, message]));
			messages.forEach((incoming) => {
				const receipt = latestRead.current;
				const message =
					receipt && incoming.receiverId === receipt.readerId && incoming.createdAt <= receipt.readAt
						? { ...incoming, messageStatus: MessageStatus.READ, readAt: receipt.readAt }
						: incoming;
				const existing = byId.get(message._id);
				byId.set(
					message._id,
					existing?.messageStatus === MessageStatus.READ && message.messageStatus === MessageStatus.SENT
						? { ...message, messageStatus: MessageStatus.READ, readAt: existing.readAt }
						: message,
				);
			});
			return Array.from(byId.values()).sort(
				(a, b) => a.createdAt.localeCompare(b.createdAt) || a._id.localeCompare(b._id),
			);
		});
	}, []);
	const markRead = useCallback(
		async function mark() {
			if (document.visibilityState !== 'visible') return;
			if (reading.current) {
				readAgain.current = true;
				return;
			}
			reading.current = true;
			try {
				await read({ variables: { input: { conversationId } } });
				refreshConversations();
			} catch {
				toast.error(t('messaging.readError'));
			} finally {
				reading.current = false;
				if (readAgain.current) {
					readAgain.current = false;
					void mark();
				}
			}
		},
		[conversationId, read, refreshConversations, t],
	);
	useEffect(() => {
		if (!data?.getMessages) return;
		merge(data.getMessages.list);
		if (!opened.current) {
			opened.current = true;
			void markRead();
		}
	}, [data, merge, markRead]);
	useEffect(() => {
		const received = (event: MessageEvent) => {
			try {
				const payload = JSON.parse(event.data) as MessagingSocketEvent;
				if (payload.conversationId !== conversationId) return;
				if (payload.event === 'messageReceived' && payload.message?._id && payload.message.receiverId === userId) {
					merge([payload.message]);
					void markRead();
				} else if (payload.event === 'messagesRead' && payload.readerId !== userId) {
					latestRead.current = payload;
					setItems((previous) =>
						previous.map((message) =>
							message.senderId === userId &&
							message.receiverId === payload.readerId &&
							message.createdAt <= payload.readAt
								? { ...message, messageStatus: MessageStatus.READ, readAt: payload.readAt }
								: message,
						),
					);
				}
			} catch {
				/* Ignore unrelated or malformed frames. */
			}
		};
		const resume = () => {
			if (document.visibilityState !== 'visible') return;
			void refetch()
				.then(() => markRead())
				.catch(() => undefined);
		};
		socket?.addEventListener('message', received);
		socket?.addEventListener('open', resume);
		window.addEventListener('focus', resume);
		document.addEventListener('visibilitychange', resume);
		return () => {
			socket?.removeEventListener('message', received);
			socket?.removeEventListener('open', resume);
			window.removeEventListener('focus', resume);
			document.removeEventListener('visibilitychange', resume);
		};
	}, [socket, conversationId, userId, merge, markRead, refetch]);
	useEffect(() => {
		if (nearBottom.current && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
	}, [items.length]);
	const submit = async (event?: React.FormEvent) => {
		event?.preventDefault();
		const messageContent = draft.trim();
		if (!messageContent || submitting.current || !data?.getMessages || error) return;
		submitting.current = true;
		const submitted = draft;
		try {
			const result = await send({ variables: { input: { conversationId, messageContent } } });
			if (!result.data?.sendMessage) throw new Error('Missing message');
			nearBottom.current = true;
			merge([result.data.sendMessage]);
			setDraft((current) => (current === submitted ? '' : current));
			refreshConversations();
		} catch {
			toast.error(t('messaging.sendError'));
		} finally {
			submitting.current = false;
		}
	};
	const loadEarlier = async () => {
		if (olderLoading) return;
		setOlderLoading(true);
		const previousHeight = listRef.current?.scrollHeight ?? 0;
		const previousTop = listRef.current?.scrollTop ?? 0;
		try {
			const result = await client.query<{ getMessages: Messages }, { input: MessagesInquiry }>({
				query: GET_MESSAGES,
				variables: { input: { ...inquiry, page: olderPage.current + 1 } },
				fetchPolicy: 'network-only',
				context: { suppressErrorAlert: true },
			});
			nearBottom.current = false;
			merge(result.data.getMessages.list);
			olderPage.current += 1;
			requestAnimationFrame(() => {
				if (listRef.current) listRef.current.scrollTop = previousTop + listRef.current.scrollHeight - previousHeight;
			});
		} catch {
			toast.error(t('messaging.error'));
		} finally {
			setOlderLoading(false);
		}
	};
	const listedCounterpart = conversation?.participantData?.find((member) => member._id !== userId);
	const otherId =
		listedCounterpart?._id ??
		conversation?.participantIds.find((id) => id !== userId) ??
		(items[0] ? (items[0].senderId === userId ? items[0].receiverId : items[0].senderId) : '');
	const { data: memberData } = useQuery<{ getMember: MessagingMember | null }>(GET_MESSAGING_MEMBER, {
		variables: { input: otherId },
		skip: Boolean(listedCounterpart) || !otherId,
		context: { suppressErrorAlert: true },
	});
	const counterpart = listedCounterpart ?? memberData?.getMember;
	const name = counterpart?.memberFullName || counterpart?.memberNick || t('messaging.conversation') || '';
	const locale = i18n.language === 'kr' ? 'ko' : i18n.language;
	const time = (value: string) =>
		new Date(value).toLocaleString(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
	return (
		<section className="messaging-chat" aria-label={t('messaging.conversation')}>
			<header className="messaging-chat-header">
				<Button component={Link} href="/messages" className="messaging-back" startIcon={<ArrowBackIcon />}>
					{t('messaging.back')}
				</Button>
				<Link
					className="messaging-counterpart"
					href={otherId ? { pathname: '/member', query: { memberId: otherId } } : '/messages'}
				>
					<Avatar src={counterpart?.memberImage ? packageImageUrl(counterpart.memberImage) : undefined} alt={name}>
						{name.charAt(0)}
					</Avatar>
					<span>
						<strong>{name}</strong>
						{counterpart && (
							<small>{t(counterpart.memberType === MemberType.AGENT ? 'agents.travelAgent' : 'agents.member')}</small>
						)}
					</span>
				</Link>
				{otherId && (
					<Button
						className="messaging-view-profile"
						component={Link}
						href={`/member?memberId=${otherId}`}
						variant="outlined"
					>
						{t('agents.viewProfile')}
					</Button>
				)}
			</header>
			<div
				className="messaging-history"
				ref={listRef}
				role="log"
				aria-label={t('messaging.history')}
				aria-live="polite"
				aria-relevant="additions"
				onScroll={() => {
					const list = listRef.current;
					if (list) nearBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < 90;
				}}
			>
				{loading && !items.length && (
					<div className="messaging-state" role="status">
						<CircularProgress size={24} />
						<span>{t('messaging.loading')}</span>
					</div>
				)}
				{error && (
					<Alert
						severity="error"
						action={<Button onClick={() => void refetch().catch(() => undefined)}>{t('messaging.retry')}</Button>}
					>
						{t('messaging.error')}
					</Alert>
				)}
				{!loading && !error && !items.length && <p className="messaging-hint">{t('messaging.start')}</p>}
				{items.length < (data?.getMessages.metaCounter?.[0]?.total ?? 0) && (
					<Button className="messaging-earlier" disabled={olderLoading} onClick={() => void loadEarlier()}>
						{t('messaging.earlier')}
					</Button>
				)}
				{items.map((message) => (
					<article key={message._id} className={`messaging-message ${message.senderId === userId ? 'is-own' : ''}`}>
						<p>{message.messageContent}</p>
						<footer>
							<time dateTime={message.createdAt}>{time(message.createdAt)}</time>
							{message.senderId === userId && (
								<span>{t(message.messageStatus === MessageStatus.READ ? 'messaging.read' : 'messaging.sent')}</span>
							)}
						</footer>
					</article>
				))}
			</div>
			<form className="messaging-composer" onSubmit={(event) => void submit(event)} noValidate>
				<TextField
					multiline
					minRows={1}
					maxRows={4}
					fullWidth
					value={draft}
					placeholder={t('messaging.write')}
					inputProps={{ 'aria-label': t('messaging.write') }}
					onChange={(event) => setDraft(event.target.value)}
					onKeyDown={(event) => {
						if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
							event.preventDefault();
							void submit();
						}
					}}
				/>
				<Button
					variant="contained"
					type="submit"
					startIcon={<SendIcon />}
					disabled={sending || loading || Boolean(error) || !draft.trim()}
				>
					{t('messaging.send')}
				</Button>
			</form>
		</section>
	);
}
