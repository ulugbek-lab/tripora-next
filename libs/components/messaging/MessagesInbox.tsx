import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Alert, Avatar, Badge, Button, CircularProgress, Pagination } from '@mui/material';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import { useQuery, useReactiveVar } from '@apollo/client';
import { useTranslation } from 'next-i18next';
import { socketVar, userVar } from '../../../apollo/store';
import { GET_MY_CONVERSATIONS, GET_UNREAD_MESSAGE_COUNT } from '../../../apollo/user/messaging';
import { Conversations, ConversationsInquiry } from '../../types/messaging/messaging';
import { MessageStatus } from '../../enums/message.enum';
import { MemberType } from '../../enums/member.enum';
import { packageImageUrl } from '../travelPackage/TravelPackageCard';
import ConversationChat from './ConversationChat';

export default function MessagesInbox() {
	const { t, i18n } = useTranslation('common');
	const router = useRouter();
	const user = useReactiveVar(userVar);
	const socket = useReactiveVar(socketVar);
	const [page, setPage] = useState(1);
	const selected =
		typeof router.query.conversationId === 'string' && /^[a-f\d]{24}$/i.test(router.query.conversationId)
			? router.query.conversationId
			: '';
	const { data, loading, error, refetch } = useQuery<
		{ getMyConversations: Conversations },
		{ input: ConversationsInquiry }
	>(GET_MY_CONVERSATIONS, {
		variables: { input: { page, limit: 20 } },
		fetchPolicy: 'network-only',
		context: { suppressErrorAlert: true },
	});
	const refresh = useCallback(() => {
		if (page !== 1) setPage(1);
		else void refetch().catch(() => undefined);
	}, [page, refetch]);
	useEffect(() => {
		const received = (event: MessageEvent) => {
			try {
				const payload = JSON.parse(event.data);
				if (payload.event === 'messageReceived' && payload.message?.receiverId === user._id) refresh();
			} catch {
				/* Ignore unrelated frames. */
			}
		};
		const focus = () => {
			if (document.visibilityState === 'visible') refresh();
		};
		socket?.addEventListener('message', received);
		socket?.addEventListener('open', refresh);
		window.addEventListener('focus', focus);
		return () => {
			socket?.removeEventListener('message', received);
			socket?.removeEventListener('open', refresh);
			window.removeEventListener('focus', focus);
		};
	}, [socket, user._id, refresh]);
	const { data: unreadData } = useQuery<{ getUnreadMessageCount: number }>(GET_UNREAD_MESSAGE_COUNT, {
		fetchPolicy: 'cache-only',
	});
	const unreadCount = unreadData?.getUnreadMessageCount ?? 0;
	const list = data?.getMyConversations.list ?? [];
	const total = data?.getMyConversations.metaCounter?.[0]?.total ?? 0;
	const locale = i18n.language === 'kr' ? 'ko' : i18n.language;
	return (
		<div className={`messaging-workspace ${selected ? 'has-conversation' : ''}`}>
			<aside className="messaging-sidebar" aria-label={t('messaging.title')}>
				<header className="messaging-sidebar-heading">
					<span className="messaging-eyebrow">{t('messaging.inbox')}</span>
					<div>
						<h2>{t('messaging.title')}</h2>
						{unreadCount > 0 && (
							<span className="messaging-unread-count" aria-label={t('messaging.unread', { count: unreadCount })}>
								{unreadCount}
							</span>
						)}
					</div>
				</header>
				{loading && !data && (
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
				{!loading && !error && !list.length && (
					<div className="messaging-empty">
						<ForumOutlinedIcon />
						<h3>{t('messaging.empty')}</h3>
						<p>{t(user.memberType === MemberType.AGENT ? 'messaging.emptyAgent' : 'messaging.emptyUser')}</p>
						{user.memberType === MemberType.USER && (
							<Button component={Link} href="/agent" variant="outlined">
								{t('home.nav.agents')}
							</Button>
						)}
					</div>
				)}
				<div className="messaging-conversations">
					{list.map((conversation) => {
						const other = conversation.participantData?.find((member) => member._id !== user._id);
						const name = other?.memberFullName || other?.memberNick || t('messaging.conversation') || '';
						const unread =
							conversation.lastMessageData?.receiverId === user._id &&
							conversation.lastMessageData.messageStatus === MessageStatus.SENT;
						return (
							<Link
								key={conversation._id}
								href={{ pathname: '/messages', query: { conversationId: conversation._id } }}
								className={`messaging-conversation ${selected === conversation._id ? 'is-selected' : ''}`}
								aria-current={selected === conversation._id ? 'page' : undefined}
							>
								<Badge variant="dot" color="primary" invisible={!unread}>
									<Avatar src={other?.memberImage ? packageImageUrl(other.memberImage) : undefined} alt={name}>
										{name.charAt(0)}
									</Avatar>
								</Badge>
								<span className="messaging-preview">
									<strong>{name}</strong>
									{other && (
										<small className="messaging-member-role">
											{t(other.memberType === MemberType.AGENT ? 'agents.agent' : 'agents.member')}
										</small>
									)}
									<span>{conversation.lastMessageData?.messageContent || t('messaging.start')}</span>
								</span>
								<time dateTime={conversation.lastMessageAt || conversation.createdAt}>
									{new Date(conversation.lastMessageAt || conversation.createdAt).toLocaleDateString(locale, {
										month: 'short',
										day: 'numeric',
									})}
								</time>
							</Link>
						);
					})}
				</div>
				{total > 20 && (
					<Pagination
						size="small"
						count={Math.ceil(total / 20)}
						page={page}
						onChange={(_, value) => setPage(value)}
						aria-label={t('messaging.pages')}
					/>
				)}
			</aside>
			{selected ? (
				<ConversationChat
					key={selected}
					conversationId={selected}
					conversation={list.find((item) => item._id === selected)}
					userId={user._id}
					refreshConversations={refresh}
				/>
			) : (
				<section className="messaging-chat messaging-select">
					<ForumOutlinedIcon />
					<h2>{t('messaging.select')}</h2>
					<p>{t('messaging.selectDescription')}</p>
				</section>
			)}
		</div>
	);
}
