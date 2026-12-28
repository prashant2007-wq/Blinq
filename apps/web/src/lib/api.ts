import type {
  QrSessionConfirmResponse,
  QrSessionCreateResponse,
  QrSessionStatusResponse,
  SessionResponse,
  UpdateProfileInput,
} from "@blinq/shared";
import { getFirebaseAuth, isFirebaseConfigured } from "./firebase";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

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

  const response = await fetch(`${API_BASE_URL}${path}`, {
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
};
