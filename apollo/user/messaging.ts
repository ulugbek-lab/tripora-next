import { gql } from '@apollo/client';

const MESSAGE_FIELDS = gql`
	fragment MessagingMessage on Message {
		_id
		conversationId
		senderId
		receiverId
		messageType
		messageContent
		messageStatus
		readAt
		createdAt
		updatedAt
	}
`;
export const GET_MY_CONVERSATIONS = gql`
	query GetMyConversations($input: ConversationsInquiry!) {
		getMyConversations(input: $input) {
			list {
				_id
				participantIds
				lastMessageId
				lastMessageAt
				createdAt
				updatedAt
				participantData {
					_id
					memberNick
					memberFullName
					memberImage
					memberType
					memberStatus
				}
				lastMessageData {
					...MessagingMessage
				}
			}
			metaCounter {
				total
			}
		}
	}
	${MESSAGE_FIELDS}
`;
export const GET_MESSAGES = gql`
	query GetMessages($input: MessagesInquiry!) {
		getMessages(input: $input) {
			list {
				...MessagingMessage
			}
			metaCounter {
				total
			}
		}
	}
	${MESSAGE_FIELDS}
`;
export const GET_UNREAD_MESSAGE_COUNT = gql`
	query GetUnreadMessageCount {
		getUnreadMessageCount
	}
`;
export const CREATE_CONVERSATION = gql`
	mutation CreateConversation($input: CreateConversationInput!) {
		createConversation(input: $input) {
			_id
			participantIds
			createdAt
			updatedAt
		}
	}
`;
export const SEND_MESSAGE = gql`
	mutation SendMessage($input: SendMessageInput!) {
		sendMessage(input: $input) {
			...MessagingMessage
		}
	}
	${MESSAGE_FIELDS}
`;
export const MARK_MESSAGES_READ = gql`
	mutation MarkMessagesRead($input: MarkMessagesReadInput!) {
		markMessagesRead(input: $input)
	}
`;

// Used only when a deep-linked conversation is outside the current inbox page.
export const GET_MESSAGING_MEMBER = gql`
	query GetMessagingMember($input: String!) {
		getMember(memberId: $input) {
			_id
			memberNick
			memberFullName
			memberImage
			memberType
			memberStatus
		}
	}
`;
