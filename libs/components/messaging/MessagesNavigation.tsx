import React, { useEffect } from 'react';
import Link from 'next/link';
import { Badge, IconButton } from '@mui/material';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import { useQuery, useReactiveVar } from '@apollo/client';
import { useTranslation } from 'next-i18next';
import { useRouter } from 'next/router';
import { socketVar, userVar } from '../../../apollo/store';
import { syncSocketAuth } from '../../../apollo/client';
import { GET_UNREAD_MESSAGE_COUNT } from '../../../apollo/user/messaging';
import { MemberType } from '../../enums/member.enum';

export default function MessagesNavigation() {
	const { t } = useTranslation('common');
	const router = useRouter();
	const user = useReactiveVar(userVar);
	const socket = useReactiveVar(socketVar);
	const allowed = Boolean(user._id && [MemberType.USER, MemberType.AGENT].includes(user.memberType as MemberType));
	const { data, loading, refetch } = useQuery<{ getUnreadMessageCount: number }>(GET_UNREAD_MESSAGE_COUNT, {
		skip: !allowed,
		fetchPolicy: 'network-only',
		context: { suppressErrorAlert: true },
	});
	useEffect(() => {
		syncSocketAuth();
	}, [user]);
	useEffect(() => {
		if (!allowed) return;
		const refresh = () => {
			void refetch().catch(() => undefined);
		};
		const focus = () => {
			syncSocketAuth();
			refresh();
		};
		const received = (event: MessageEvent) => {
			try {
				const payload = JSON.parse(event.data);
				if (payload.event === 'messageReceived' && payload.message?.receiverId === user._id) refresh();
			} catch {
				/* Ignore non-JSON socket frames. */
			}
		};
		socket?.addEventListener('message', received);
		socket?.addEventListener('open', refresh);
		window.addEventListener('focus', focus);
		return () => {
			socket?.removeEventListener('message', received);
			socket?.removeEventListener('open', refresh);
			window.removeEventListener('focus', focus);
		};
	}, [socket, allowed, user._id, refetch]);
	if (!allowed) return null;
	const count = loading ? 0 : data?.getUnreadMessageCount ?? 0;
	return (
		<IconButton
			className="home-messages-control"
			component={Link}
			href="/messages"
			aria-label={count ? t('messaging.unread', { count }) : t('messaging.title')}
			aria-current={router.pathname === '/messages' ? 'page' : undefined}
		>
			<Badge badgeContent={count} max={99} color="primary">
				<ChatBubbleOutlineIcon />
			</Badge>
		</IconButton>
	);
}
