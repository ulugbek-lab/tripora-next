import { useMemo } from 'react';
import { ApolloClient, ApolloLink, InMemoryCache, split, from, NormalizedCacheObject } from '@apollo/client';
import createUploadLink from 'apollo-upload-client/public/createUploadLink.js';
import { WebSocketLink } from '@apollo/client/link/ws';
import { getMainDefinition } from '@apollo/client/utilities';
import { onError } from '@apollo/client/link/error';
import decodeJWT, { JwtPayload } from 'jwt-decode';
import { getJwtToken, setJwtToken, updateUserInfo, logOut } from '../libs/auth';
import { TokenRefreshLink } from 'apollo-link-token-refresh';
import { sweetErrorAlert } from '../libs/sweetAlert';
import { socketVar } from './store';
let apolloClient: ApolloClient<NormalizedCacheObject>;

function getHeaders() {
	const headers = {} as HeadersInit;
	const token = getJwtToken();
	// @ts-ignore
	if (token) headers['Authorization'] = `Bearer ${token}`;
	return headers;
}

const tokenRefreshLink = new TokenRefreshLink({
	accessTokenField: 'accessToken',
	isTokenValidOrUndefined: (operation) => {
		const token = getJwtToken();
		if (!token || ['Login', 'Signup'].includes(operation.operationName)) return true;
		try {
			const { exp } = decodeJWT<JwtPayload>(token);
			return Boolean(exp && exp * 1000 > Date.now());
		} catch {
			return false;
		}
	},
	fetchAccessToken: () => fetch(process.env.REACT_APP_API_GRAPHQL_URL as string, {
		method: 'POST',
		credentials: 'include',
		headers: { 'Content-Type': 'application/json', 'Apollo-Require-Preflight': 'true' },
		body: JSON.stringify({ query: 'mutation { accessToken: refreshToken }' }),
	}),
	handleFetch: (accessToken) => {
		if (!getJwtToken()) return;
		updateUserInfo(accessToken);
		setJwtToken(accessToken);
	},
	handleError: () => { void logOut(); },
});

let sharedSocketClient: LoggingWebSocket | undefined;
export function syncSocketAuth() { sharedSocketClient?.syncAuth(); }

// Custom WebSocket client
class LoggingWebSocket {
 private socket!: WebSocket;
 private token = '';
 constructor(private url: string) {
  sharedSocketClient = this;
  this.connect();
 }
 private connect() {
  this.token = getJwtToken() || '';
  this.socket = new WebSocket(`${this.url}?token=${encodeURIComponent(this.token)}`);
  socketVar(this.socket);
 }
 public syncAuth() {
  if (this.token === (getJwtToken() || '') && [WebSocket.CONNECTING, WebSocket.OPEN].includes(this.socket.readyState)) return;
  this.socket.close();
  this.connect();
 }

	send(data: string | ArrayBuffer | SharedArrayBuffer | Blob | ArrayBufferView) {
		this.socket.send(data);
	}

	close() {
		this.socket.close();
	}
}

function createIsomorphicLink() {
	if (typeof window !== 'undefined') {
		const authLink = new ApolloLink((operation, forward) => {
			operation.setContext(({ headers = {} }) => ({
				headers: {
					...headers,
					...getHeaders(),
					'Apollo-Require-Preflight': 'true',
				},
			}));
			return forward(operation);
		});

		// @ts-ignore
		const link = new createUploadLink({
			uri: process.env.REACT_APP_API_GRAPHQL_URL,
			credentials: 'include',
		});

		/* WEBSOCKET SUBSCRIPTION LINK */
		const wsLink = new WebSocketLink({
			uri: process.env.REACT_APP_API_WS ?? 'ws://127.0.0.1:3001',
			options: {
				reconnect: false,
				timeout: 30000,
				connectionParams: () => {
					return { headers: getHeaders() };
				},
			},
			webSocketImpl: LoggingWebSocket,
		});

		const errorLink = onError(({ graphQLErrors, networkError, response, operation }) => {
			if (graphQLErrors) {
				graphQLErrors.map(({ message, locations, path, extensions }) => {
					console.log(`[GraphQL error]: Message: ${message}, Loaction: ${locations}, path: ${path}`);
					if (!operation.getContext().suppressErrorAlert && !message.includes('input')) {
						sweetErrorAlert(message);
					}
				});
			}
			if (networkError) console.log(`[Network error]: ${networkError}`);
			// @ts-ignore
			if (networkError?.statusCode === 401) {
			}
		});

		const splitLink = split(
			({ query }) => {
				const definition = getMainDefinition(query);
				return definition.kind === 'OperationDefinition' && definition.operation === 'subscription';
			},
			wsLink,
			authLink.concat(link),
		);

		return from([errorLink, tokenRefreshLink, splitLink]);
	}
}

function createApolloClient() {
	return new ApolloClient({
		ssrMode: typeof window === 'undefined',
		link: createIsomorphicLink(),
		cache: new InMemoryCache(),
		resolvers: {},
	});
}

export function initializeApollo(initialState = null) {
	const _apolloClient = apolloClient ?? createApolloClient();
	if (initialState) _apolloClient.cache.restore(initialState);
	if (typeof window === 'undefined') return _apolloClient;
	if (!apolloClient) apolloClient = _apolloClient;

	return _apolloClient;
}

export function useApollo(initialState: any) {
	return useMemo(() => initializeApollo(initialState), [initialState]);
}

/**
import { ApolloClient, InMemoryCache, createHttpLink } from "@apollo/client";

// No Subscription required for develop process

const httpLink = createHttpLink({
  uri: "http://localhost:3009/graphql",
});

const client = new ApolloClient({
  link: httpLink,
  cache: new InMemoryCache(),
});

export default client;
*/
