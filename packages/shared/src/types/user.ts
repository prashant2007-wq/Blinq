export interface UserProfile {
  id: string;
  firebaseUid: string;
  name: string;
  username: string;
  phone: string | null;
  email: string | null;
  avatar: string | null;
  bio: string | null;
  lastSeen: string;
  createdAt: string;
  updatedAt: string;
}

export interface SessionResponse {
  user: UserProfile;
  needsOnboarding: boolean;
}

export interface PublicUser {
  id: string;
  name: string;
  username: string;
  avatar: string | null;
  bio: string | null;
  lastSeen: string;
  isOnline?: boolean;
}
