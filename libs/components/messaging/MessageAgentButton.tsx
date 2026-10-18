import React from 'react';
import { Button } from '@mui/material';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import { useMutation, useReactiveVar } from '@apollo/client';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import toast from 'react-hot-toast';
import { userVar } from '../../../apollo/store';
import { CREATE_CONVERSATION } from '../../../apollo/user/messaging';
import { MemberType } from '../../enums/member.enum';
import { Conversation, CreateConversationInput } from '../../types/messaging/messaging';

export default function MessageAgentButton({
	memberId,
	memberType,
	className,
	variant = 'contained',
}: {
	memberId: string;
	memberType: MemberType;
	className?: string;
	variant?: 'contained' | 'outlined';
}) {
	const user = useReactiveVar(userVar);
	const router = useRouter();
	const { t } = useTranslation('common');
	const [create, { loading }] = useMutation<{ createConversation: Conversation }, { input: CreateConversationInput }>(
		CREATE_CONVERSATION,
		{ context: { suppressErrorAlert: true } },
	);
	if (memberType !== MemberType.AGENT || memberId === user._id || (user._id && user.memberType !== MemberType.USER))
		return null;
	const start = async () => {
		if (!user._id) {
			toast.error(t('messaging.signIn'));
			await router.push({ pathname: '/account/join', query: { referrer: router.asPath } });
			return;
		}
		if (loading) return;
		try {
			const result = await create({ variables: { input: { targetMemberId: memberId } } });
			const id = result.data?.createConversation._id;
			if (!id) throw new Error('Missing conversation');
			await router.push({ pathname: '/messages', query: { conversationId: id } });
		} catch {
			toast.error(t('messaging.error'));
		}
	};
	return (
		<Button
			className={className}
			type="button"
			variant={variant}
			startIcon={<ChatBubbleOutlineIcon />}
			disabled={loading}
			onClick={() => void start()}
		>
			{t('messaging.messageAgent')}
		</Button>
	);
}
