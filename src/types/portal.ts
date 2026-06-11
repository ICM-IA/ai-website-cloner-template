export type UserRole = 'CLIENT' | 'ADVISOR' | 'ADMIN';
export type UserStatus = 'PENDING' | 'ACTIVE' | 'REJECTED';
export type ReferralStatus = 'PENDING' | 'CLOSED' | 'REWARDED';

export interface AdvisorOption {
  id: string;
  name: string;
}

export interface ClientProject {
  id: string;
  name: string;
  country: string;
  city: string;
  status: string;
  totalAmount: number;
  createdAt: string;
}

export interface ProjectUpdate {
  id: string;
  title: string;
  body: string | null;
  imageUrl: string | null;
  projectId: string;
  projectName: string;
  createdAt: string;
}

export interface ClientDocument {
  id: string;
  name: string;
  fileUrl: string;
  type: string;
  projectId: string;
  projectName: string;
  createdAt: string;
}

export interface ReferralSummary {
  id: string;
  referredName: string;
  status: ReferralStatus;
  reward: number | null;
  createdAt: string;
}
