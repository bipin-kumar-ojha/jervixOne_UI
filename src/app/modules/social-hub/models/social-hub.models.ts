export type SocialPlatform = 'linkedin' | 'instagram';
export type SocialPostStatus =
  | 'draft' | 'pending_approval' | 'approved' | 'scheduled'
  | 'publishing' | 'published' | 'failed' | 'rejected';
export type SubscriptionStatus =
  | 'active' | 'trial' | 'not_subscribed' | 'expired' | 'payment_failed' | 'cancelled';

export interface SocialMedia {
  id: string;
  name: string;
  type: 'image' | 'video';
  url: string;
  thumbnailUrl: string;
  size: string;
  dimensions?: string;
  duration?: string;
  uploadedBy: string;
  uploadedAt: string;
  usageCount: number;
}

export interface ApprovalHistory {
  id: string;
  action: string;
  comment?: string;
  performedBy: string;
  performedAt: string;
}

export interface SocialPost {
  id: string;
  organizationId: string;
  title: string;
  caption: string;
  hashtags: string[];
  link?: string;
  platforms: SocialPlatform[];
  media: SocialMedia[];
  status: SocialPostStatus;
  campaign?: string;
  createdBy: string;
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
  scheduledAt?: string;
  publishedAt?: string;
  failureReason?: string;
  approvalHistory: ApprovalHistory[];
}

export interface SocialAccount {
  id: string;
  platform: SocialPlatform;
  accountName: string;
  accountHandle: string;
  avatarUrl?: string;
  status: 'connected' | 'disconnected' | 'expiring';
  connectedBy?: string;
  connectedAt?: string;
  expiresAt?: string;
  lastSyncedAt?: string;
  permissions: string[];
  health: 'healthy' | 'attention' | 'disconnected';
}

export interface SocialHubSubscription {
  planName: string;
  price: number;
  billingCycle: 'month';
  status: SubscriptionStatus;
  trialEndsAt?: string;
  renewalDate?: string;
}

export interface SocialHubSettings {
  timezone: string;
  publishingOption: 'draft' | 'schedule' | 'publish';
  defaultPlatforms: SocialPlatform[];
  approvalEnabled: boolean;
  approvalRequired: boolean;
  notifications: Record<string, boolean>;
  imageTypes: string;
  videoTypes: string;
  maxImageSize: number;
  maxVideoSize: number;
  retention: string;
  signature: string;
  defaultHashtags: string;
  website: string;
}

