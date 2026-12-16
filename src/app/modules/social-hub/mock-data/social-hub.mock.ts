import { SocialAccount, SocialHubSettings, SocialHubSubscription, SocialMedia, SocialPost } from '../models/social-hub.models';

export const MOCK_MEDIA: SocialMedia[] = [
  { id: 'm1', name: 'product-launch.jpg', type: 'image', url: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=900', thumbnailUrl: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=400', size: '1.8 MB', dimensions: '1600 × 900', uploadedBy: 'Ananya Sharma', uploadedAt: '2026-07-26T10:00:00', usageCount: 3 },
  { id: 'm2', name: 'team-celebration.jpg', type: 'image', url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=900', thumbnailUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400', size: '2.2 MB', dimensions: '1920 × 1080', uploadedBy: 'Ravi Ojha', uploadedAt: '2026-07-25T12:30:00', usageCount: 6 },
  { id: 'm3', name: 'workspace-tour.mp4', type: 'video', url: '', thumbnailUrl: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=400', size: '18.6 MB', dimensions: '1080p', duration: '00:42', uploadedBy: 'Priya Singh', uploadedAt: '2026-07-22T09:20:00', usageCount: 1 },
  { id: 'm4', name: 'hiring-banner.jpg', type: 'image', url: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900', thumbnailUrl: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=400', size: '980 KB', dimensions: '1200 × 628', uploadedBy: 'Ananya Sharma', uploadedAt: '2026-07-20T14:00:00', usageCount: 2 },
];

const history = (action: string, person = 'Ananya Sharma'): any[] => [
  { id: crypto.randomUUID(), action: 'Created', performedBy: person, performedAt: '2026-07-25T10:00:00' },
  { id: crypto.randomUUID(), action, performedBy: action === 'Approved' ? 'Arjun Mehta' : person, performedAt: '2026-07-26T11:30:00' },
];

export const MOCK_POSTS: SocialPost[] = [
  { id: 'p1', organizationId: 'org-1', title: 'Product launch announcement', caption: 'A smarter way to bring people, projects and progress together is almost here.', hashtags: ['JervixOne', 'FutureOfWork'], link: 'https://jervix.com', platforms: ['linkedin', 'instagram'], media: [MOCK_MEDIA[0]], status: 'scheduled', campaign: 'Product Launch', createdBy: 'Ananya Sharma', approvedBy: 'Arjun Mehta', createdAt: '2026-07-24T10:00:00', updatedAt: '2026-07-27T09:00:00', scheduledAt: '2026-08-01T10:30:00', approvalHistory: history('Approved') },
  { id: 'p2', organizationId: 'org-1', title: 'Employee achievement', caption: 'Celebrating the brilliant people who make every milestone possible. Congratulations to our July champions!', hashtags: ['TeamJervix', 'EmployeeSpotlight'], platforms: ['linkedin'], media: [MOCK_MEDIA[1]], status: 'published', campaign: 'People & Culture', createdBy: 'Ravi Ojha', approvedBy: 'Arjun Mehta', createdAt: '2026-07-20T09:00:00', updatedAt: '2026-07-24T12:00:00', publishedAt: '2026-07-24T12:00:00', approvalHistory: history('Published') },
  { id: 'p3', organizationId: 'org-1', title: 'Hiring announcement', caption: 'We are growing! Join a team that turns ambitious ideas into meaningful products.', hashtags: ['WeAreHiring', 'Careers'], link: 'https://jervix.com/careers', platforms: ['linkedin', 'instagram'], media: [MOCK_MEDIA[3]], status: 'pending_approval', campaign: 'Hiring 2026', createdBy: 'Priya Singh', createdAt: '2026-07-28T15:00:00', updatedAt: '2026-07-28T15:00:00', scheduledAt: '2026-08-03T11:00:00', approvalHistory: history('Submitted') },
  { id: 'p4', organizationId: 'org-1', title: 'New feature update', caption: 'Your workday just got simpler. Explore the new attendance insights in JervixOne.', hashtags: ['ProductUpdate', 'HRTech'], platforms: ['linkedin'], media: [], status: 'draft', campaign: 'Product Education', createdBy: 'Ananya Sharma', createdAt: '2026-07-29T11:00:00', updatedAt: '2026-07-29T11:00:00', approvalHistory: history('Draft saved') },
  { id: 'p5', organizationId: 'org-1', title: 'Company milestone', caption: 'Another milestone, made possible by our customers and team.', hashtags: ['Milestone', 'Growth'], platforms: ['instagram'], media: [MOCK_MEDIA[1]], status: 'failed', campaign: 'Brand', createdBy: 'Ravi Ojha', createdAt: '2026-07-18T08:00:00', updatedAt: '2026-07-27T08:00:00', scheduledAt: '2026-07-27T08:00:00', failureReason: 'Platform token expired. Reconnect the Instagram account and retry.', approvalHistory: history('Publishing failed') },
  { id: 'p6', organizationId: 'org-1', title: 'Festival greeting', caption: 'Wishing everyone a joyful Independence Day filled with pride and possibility.', hashtags: ['IndependenceDay', 'JervixOne'], platforms: ['linkedin', 'instagram'], media: [], status: 'rejected', campaign: 'Festivals', createdBy: 'Priya Singh', createdAt: '2026-07-21T13:00:00', updatedAt: '2026-07-22T09:00:00', approvalHistory: history('Rejected') },
];

export const MOCK_ACCOUNTS: SocialAccount[] = [
  { id: 'a1', platform: 'linkedin', accountName: 'Jervix Technologies', accountHandle: 'Jervix Technologies LinkedIn Page', status: 'connected', connectedBy: 'Bipin Kumar', connectedAt: '2026-06-12T10:00:00', expiresAt: '2026-10-12T10:00:00', lastSyncedAt: '2026-07-30T09:48:00', permissions: ['Create posts', 'Read organization posts', 'View analytics'], health: 'healthy' },
  { id: 'a2', platform: 'instagram', accountName: '@jervixtechnologies', accountHandle: 'Jervix Technologies Instagram Account', status: 'connected', connectedBy: 'Bipin Kumar', connectedAt: '2026-06-15T12:00:00', expiresAt: '2026-08-15T12:00:00', lastSyncedAt: '2026-07-30T09:42:00', permissions: ['Publish content', 'Read profile', 'View insights'], health: 'attention' },
];

export const MOCK_SUBSCRIPTION: SocialHubSubscription = {
  planName: 'Social Hub Premium', price: 999, billingCycle: 'month', status: 'active', renewalDate: '2026-08-12',
};

export const MOCK_SETTINGS: SocialHubSettings = {
  timezone: 'Asia/Kolkata', publishingOption: 'schedule', defaultPlatforms: ['linkedin', 'instagram'],
  approvalEnabled: true, approvalRequired: true,
  notifications: { published: true, failed: true, approvalRequested: true, approved: true, rejected: true, reminder: true, disconnected: true, tokenExpiry: true },
  imageTypes: 'JPG, PNG, WEBP', videoTypes: 'MP4, MOV', maxImageSize: 10, maxVideoSize: 100,
  retention: 'Keep indefinitely', signature: '— Team Jervix', defaultHashtags: '#JervixOne #FutureOfWork', website: 'https://jervix.com',
};

