import type {
  CallJoinPayload,
  CallRecord,
  CallType,
  ChatMessage,
  ContactInviteAcceptResponse,
  ContactInviteCreateResponse,
  ContactInvitePreviewResponse,
  ContactRecord,
  ContactsOverview,
  ConversationSummary,
  CreateConversationInput,
  MessagesPageResponse,
  QrSessionConfirmResponse,
  QrSessionCreateResponse,
  QrSessionStatusResponse,
  ReactionSummary,
  SendMessageInput,
  SessionResponse,
  SignedUploadResponse,
  SignUploadInput,
  UpdateProfileInput,
  UserSearchResult,
} from "@blinq/shared";
import { getFirebaseAuth, isFirebaseConfigured } from "./firebase";

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
  if (typeof window === "undefined") return configured;

  try {
    const parsed = new URL(configured);
    const isLocalConfig = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    const browserHost = window.location.hostname;
    if (isLocalConfig && browserHost !== "localhost" && browserHost !== "127.0.0.1") {
      parsed.hostname = browserHost;
      return parsed.toString().replace(/\/$/, "");
    }
  } catch {
    // Fallback to configured string as-is.
  }
  return configured;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function getBearerToken(overrideToken?: string): Promise<string | null> {
  if (overrideToken) return overrideToken;
  if (!isFirebaseConfigured()) return null;
  const user = getFirebaseAuth().currentUser;
  if (!user) return null;
  return user.getIdToken();
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token: tokenOverride, headers, ...rest } = options;
  const token = await getBearerToken(tokenOverride);

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let code: string | undefined;
    try {
      const payload = (await response.json()) as { error?: string; code?: string };
      if (payload.error) message = payload.error;
      code = payload.code;
    } catch {
      // Non-JSON error body
    }
    throw new ApiError(response.status, message, code);
  }

  return (await response.json()) as T;
}

export const apiClient = {
  syncSession: (token?: string) =>
    apiRequest<SessionResponse>("/auth/session", { method: "POST", token }),

  getMe: () => apiRequest<SessionResponse>("/users/me"),

  updateProfile: (input: UpdateProfileInput) =>
    apiRequest<SessionResponse>("/users/me", {
      method: "PATCH",
      body: JSON.stringify(input),
    }),

  checkUsername: (username: string) =>
    apiRequest<{ available: boolean; error?: string }>(
      `/users/check-username?username=${encodeURIComponent(username)}`,
    ),

  createQrSession: () => apiRequest<QrSessionCreateResponse>("/auth/qr", { method: "POST" }),

  getQrSessionStatus: (sessionId: string) =>
    apiRequest<QrSessionStatusResponse>(`/auth/qr/${encodeURIComponent(sessionId)}`),

  confirmQrSession: (sessionId: string, secret: string) =>
    apiRequest<QrSessionConfirmResponse>(`/auth/qr/${encodeURIComponent(sessionId)}/confirm`, {
      method: "POST",
      body: JSON.stringify({ secret }),
    }),

  searchUsers: (query: string) =>
    apiRequest<{ users: UserSearchResult[] }>(`/users/search?q=${encodeURIComponent(query)}`),

  getContacts: () => apiRequest<ContactsOverview>("/contacts"),

  sendContactRequest: (targetUserId: string) =>
    apiRequest<{ contact: ContactRecord }>("/contacts/request", {
      method: "POST",
      body: JSON.stringify({ targetUserId }),
    }),

  respondContactRequest: (requestId: string, action: "ACCEPT" | "DECLINE") =>
    apiRequest<{ status: "ACCEPTED" | "DECLINED"; contact?: ContactRecord }>(
      `/contacts/${encodeURIComponent(requestId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ action }),
      },
    ),

  blockUser: (targetUserId: string) =>
    apiRequest<{ contact: ContactRecord }>(`/contacts/${encodeURIComponent(targetUserId)}/block`, {
      method: "POST",
    }),

  unblockUser: (targetUserId: string) =>
    apiRequest<{ ok: true }>(`/contacts/${encodeURIComponent(targetUserId)}/block`, {
      method: "DELETE",
    }),

  removeContact: (targetUserId: string) =>
    apiRequest<{ ok: true }>(`/contacts/${encodeURIComponent(targetUserId)}`, {
      method: "DELETE",
    }),

  listConversations: () => apiRequest<{ conversations: ConversationSummary[] }>("/conversations"),

  createConversation: (input: CreateConversationInput) =>
    apiRequest<{ conversation: ConversationSummary }>("/conversations", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  getConversation: (conversationId: string) =>
    apiRequest<{ conversation: ConversationSummary }>(
      `/conversations/${encodeURIComponent(conversationId)}`,
    ),

  listMessages: (conversationId: string, cursor?: string) => {
    const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
    return apiRequest<MessagesPageResponse>(
      `/conversations/${encodeURIComponent(conversationId)}/messages${query}`,
    );
  },

  markConversationRead: (conversationId: string) =>
    apiRequest<{ lastReadAt: string }>(
      `/conversations/${encodeURIComponent(conversationId)}/read`,
      { method: "POST" },
    ),

  updateDisappearTimer: (conversationId: string, disappearAfter: number | null) =>
    apiRequest<{ conversation: ConversationSummary }>(
      `/conversations/${encodeURIComponent(conversationId)}/disappear`,
      {
        method: "PATCH",
        body: JSON.stringify({ disappearAfter }),
      },
    ),

  sendMessage: (input: SendMessageInput) =>
    apiRequest<{ message: ChatMessage }>("/messages", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  editMessage: (messageId: string, body: string) =>
    apiRequest<{ message: ChatMessage }>(`/messages/${encodeURIComponent(messageId)}`, {
      method: "PATCH",
      body: JSON.stringify({ body }),
    }),

  deleteMessage: (messageId: string) =>
    apiRequest<{ messageId: string; conversationId: string }>(
      `/messages/${encodeURIComponent(messageId)}`,
      { method: "DELETE" },
    ),

  toggleReaction: (messageId: string, emoji: string) =>
    apiRequest<{ messageId: string; conversationId: string; reactions: ReactionSummary[] }>(
      `/messages/${encodeURIComponent(messageId)}/reactions`,
      {
        method: "POST",
        body: JSON.stringify({ emoji }),
      },
    ),

  signUpload: (input: SignUploadInput) =>
    apiRequest<SignedUploadResponse>("/uploads/sign", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  listCalls: () => apiRequest<{ calls: CallRecord[] }>("/calls"),

  startCall: (conversationId: string, type: CallType) =>
    apiRequest<CallJoinPayload>("/calls", {
      method: "POST",
      body: JSON.stringify({ conversationId, type }),
    }),

  getCall: (callId: string) => apiRequest<CallJoinPayload>(`/calls/${encodeURIComponent(callId)}`),

  acceptCall: (callId: string) =>
    apiRequest<CallJoinPayload>(`/calls/${encodeURIComponent(callId)}/accept`, {
      method: "POST",
    }),

  declineCall: (callId: string) =>
    apiRequest<{ call: CallRecord }>(`/calls/${encodeURIComponent(callId)}/decline`, {
      method: "POST",
    }),

  endCall: (callId: string) =>
    apiRequest<{ call: CallRecord }>(`/calls/${encodeURIComponent(callId)}/end`, {
      method: "POST",
    }),

  createContactInvite: () =>
    apiRequest<ContactInviteCreateResponse>("/contacts/invite", { method: "POST" }),

  getContactInvite: (code: string) =>
    apiRequest<ContactInvitePreviewResponse>(`/contacts/invite/${encodeURIComponent(code)}`),

  acceptContactInvite: (code: string) =>
    apiRequest<ContactInviteAcceptResponse>(`/contacts/invite/${encodeURIComponent(code)}/accept`, {
      method: "POST",
    }),
};
