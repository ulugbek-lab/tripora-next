import { Member } from '../member/member';
import { TotalCounter } from '../travel-package/travel-package';
import { Direction } from '../../enums/common.enum';
import { MessageStatus, MessageType } from '../../enums/message.enum';

export type MessagingMember = Pick<
	Member,
	'_id' | 'memberNick' | 'memberFullName' | 'memberImage' | 'memberType' | 'memberStatus'
>;
export interface Message {
	_id: string;
	conversationId: string;
	senderId: string;
	receiverId: string;
	messageType: MessageType;
	messageContent: string;
	messageStatus: MessageStatus;
	readAt?: string | null;
	createdAt: string;
	updatedAt: string;
}
export interface Conversation {
	_id: string;
	participantIds: string[];
	participantData?: MessagingMember[] | null;
	lastMessageId?: string | null;
	lastMessageData?: Message | null;
	lastMessageAt?: string | null;
	createdAt: string;
	updatedAt: string;
}
export interface Conversations {
	list: Conversation[];
	metaCounter?: TotalCounter[] | null;
}
export interface Messages {
	list: Message[];
	metaCounter?: TotalCounter[] | null;
}
export interface ConversationsInquiry {
	page: number;
	limit: number;
	sort?: 'createdAt' | 'updatedAt';
	direction?: Direction;
}
export interface MessagesInquiry extends ConversationsInquiry {
	search: { conversationId: string };
}
export interface CreateConversationInput {
	targetMemberId: string;
}
export interface SendMessageInput {
	conversationId: string;
	messageContent: string;
}
export interface MarkMessagesReadInput {
	conversationId: string;
}
export type MessagingSocketEvent =
	| { event: 'messageReceived'; conversationId: string; message: Message }
	| { event: 'messagesRead'; conversationId: string; readerId: string; readAt: string };
