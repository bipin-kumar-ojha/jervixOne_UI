import { Injectable } from '@angular/core';
import { BehaviorSubject, delay, map, Observable, of } from 'rxjs';
import { MOCK_ACCOUNTS, MOCK_MEDIA, MOCK_POSTS, MOCK_SETTINGS, MOCK_SUBSCRIPTION } from '../mock-data/social-hub.mock';
import { SocialAccount, SocialHubSettings, SocialHubSubscription, SocialMedia, SocialPost, SocialPostStatus } from '../models/social-hub.models';

@Injectable({ providedIn: 'root' })
export class SocialHubMockService {
  private postsSubject = new BehaviorSubject<SocialPost[]>(structuredClone(MOCK_POSTS));
  private accountsSubject = new BehaviorSubject<SocialAccount[]>(structuredClone(MOCK_ACCOUNTS));
  private mediaSubject = new BehaviorSubject<SocialMedia[]>(structuredClone(MOCK_MEDIA));
  private subscriptionSubject = new BehaviorSubject<SocialHubSubscription>({ ...MOCK_SUBSCRIPTION });
  private settingsSubject = new BehaviorSubject<SocialHubSettings>(structuredClone(MOCK_SETTINGS));

  posts$ = this.postsSubject.asObservable();
  accounts$ = this.accountsSubject.asObservable();
  media$ = this.mediaSubject.asObservable();
  subscription$ = this.subscriptionSubject.asObservable();
  settings$ = this.settingsSubject.asObservable();

  getDashboardSummary(): Observable<Record<string, number>> {
    return this.posts$.pipe(map(posts => ({
      published: posts.filter(p => p.status === 'published').length,
      scheduled: posts.filter(p => p.status === 'scheduled').length,
      draft: posts.filter(p => p.status === 'draft').length,
      pending: posts.filter(p => p.status === 'pending_approval').length,
      failed: posts.filter(p => p.status === 'failed').length,
      accounts: this.accountsSubject.value.filter(a => a.status === 'connected').length,
    })), delay(250));
  }

  createPost(post: Partial<SocialPost>, status: SocialPostStatus): Observable<SocialPost> {
    const now = new Date().toISOString();
    const created: SocialPost = {
      id: crypto.randomUUID(), organizationId: 'org-1', title: post.title || 'Untitled post',
      caption: post.caption || '', hashtags: post.hashtags || [], platforms: post.platforms || [],
      media: post.media || [], status, campaign: post.campaign, link: post.link,
      createdBy: 'You', createdAt: now, updatedAt: now, scheduledAt: post.scheduledAt,
      approvalHistory: [{ id: crypto.randomUUID(), action: status.replace('_', ' '), performedBy: 'You', performedAt: now }],
    };
    this.postsSubject.next([created, ...this.postsSubject.value]);
    return of(created).pipe(delay(450));
  }

  updateStatus(id: string, status: SocialPostStatus, comment?: string): Observable<SocialPost | undefined> {
    let changed: SocialPost | undefined;
    this.postsSubject.next(this.postsSubject.value.map(post => {
      if (post.id !== id) return post;
      changed = { ...post, status, updatedAt: new Date().toISOString(), approvalHistory: [...post.approvalHistory, { id: crypto.randomUUID(), action: status.replace('_', ' '), comment, performedBy: 'You', performedAt: new Date().toISOString() }] };
      return changed;
    }));
    return of(changed).pipe(delay(350));
  }

  duplicatePost(id: string): Observable<SocialPost | undefined> {
    const source = this.postsSubject.value.find(p => p.id === id);
    if (!source) return of(undefined);
    const copy = { ...structuredClone(source), id: crypto.randomUUID(), title: `${source.title} (Copy)`, status: 'draft' as const, createdAt: new Date().toISOString(), scheduledAt: undefined, publishedAt: undefined };
    this.postsSubject.next([copy, ...this.postsSubject.value]);
    return of(copy).pipe(delay(350));
  }

  deletePost(id: string): Observable<boolean> {
    this.postsSubject.next(this.postsSubject.value.filter(post => post.id !== id));
    return of(true).pipe(delay(350));
  }

  connectAccount(platform: 'linkedin' | 'instagram'): Observable<SocialAccount> {
    const current = this.accountsSubject.value.find(a => a.platform === platform);
    const account: SocialAccount = current
      ? { ...current, status: 'connected', health: 'healthy', lastSyncedAt: new Date().toISOString() }
      : { id: crypto.randomUUID(), platform, accountName: platform === 'linkedin' ? 'Jervix Technologies' : '@jervixtechnologies', accountHandle: 'Newly connected account', status: 'connected', connectedBy: 'You', connectedAt: new Date().toISOString(), lastSyncedAt: new Date().toISOString(), permissions: ['Publish content', 'Read profile'], health: 'healthy' };
    this.accountsSubject.next([...this.accountsSubject.value.filter(a => a.platform !== platform), account]);
    return of(account).pipe(delay(700));
  }

  disconnectAccount(id: string): Observable<boolean> {
    this.accountsSubject.next(this.accountsSubject.value.map(a => a.id === id ? { ...a, status: 'disconnected', health: 'disconnected' } : a));
    return of(true).pipe(delay(400));
  }

  uploadMedia(file: File): Observable<SocialMedia> {
    const media: SocialMedia = { id: crypto.randomUUID(), name: file.name, type: file.type.startsWith('video') ? 'video' : 'image', url: URL.createObjectURL(file), thumbnailUrl: URL.createObjectURL(file), size: `${(file.size / 1024 / 1024).toFixed(1)} MB`, uploadedBy: 'You', uploadedAt: new Date().toISOString(), usageCount: 0 };
    this.mediaSubject.next([media, ...this.mediaSubject.value]);
    return of(media).pipe(delay(700));
  }

  deleteMedia(ids: string[]): Observable<boolean> {
    this.mediaSubject.next(this.mediaSubject.value.filter(item => !ids.includes(item.id)));
    return of(true).pipe(delay(350));
  }

  saveSettings(settings: SocialHubSettings): Observable<SocialHubSettings> {
    this.settingsSubject.next(structuredClone(settings));
    return of(settings).pipe(delay(450));
  }

  activateSubscription(): Observable<SocialHubSubscription> {
    const active = { ...this.subscriptionSubject.value, status: 'active' as const, renewalDate: '2026-08-30' };
    this.subscriptionSubject.next(active);
    return of(active).pipe(delay(700));
  }
}
