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
