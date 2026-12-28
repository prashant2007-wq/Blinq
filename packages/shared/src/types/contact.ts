import type { PublicUser } from "./user.js";

export type ContactStatus = "PENDING" | "ACCEPTED" | "BLOCKED";

export interface ContactRecord {
  id: string;
  userId: string;
  contactId: string;
  status: ContactStatus;
  createdAt: string;
  updatedAt: string;
  user?: PublicUser;
  contact?: PublicUser;
}

export type ContactRelationship =
  "NONE" | "PENDING_SENT" | "PENDING_RECEIVED" | "ACCEPTED" | "BLOCKED";

export interface UserSearchResult extends PublicUser {
  relationship: ContactRelationship;
  contactRecordId: string | null;
}

export interface ContactsOverview {
  accepted: ContactRecord[];
  incoming: ContactRecord[];
  outgoing: ContactRecord[];
  blocked: ContactRecord[];
}

export interface ContactInviteCreateResponse {
  code: string;
  expiresAt: string;
  inviter: PublicUser;
}

export interface ContactInvitePreviewResponse {
  code: string;
  expiresAt: string;
  inviter: PublicUser;
}

export interface ContactInviteAcceptResponse {
  conversationId: string;
  inviter: PublicUser;
}
