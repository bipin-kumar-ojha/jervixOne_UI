import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SocialAccount, SocialMedia, SocialPlatform, SocialPost, SocialPostStatus } from '../models/social-hub.models';

@Component({
  selector: 'sh-platform-badge', standalone: true, imports: [CommonModule],
  template: `<span class="platform" [class]="platform"><b>{{ platform === 'linkedin' ? 'in' : '◎' }}</b>{{ compact ? '' : (platform | titlecase) }}</span>`,
  styles: [`.platform{display:inline-flex;align-items:center;gap:6px;padding:5px 9px;border-radius:8px;font-size:12px;font-weight:700;background:#eef3ff;color:#2856a8}.platform.instagram{background:#fff0f5;color:#a43870}.platform b{font-size:13px}`],
})
export class PlatformBadgeComponent { @Input() platform: SocialPlatform = 'linkedin'; @Input() compact = false; }

@Component({
  selector: 'sh-status-badge', standalone: true, imports: [CommonModule],
  template: `<span class="status" [class]="status"><i></i>{{ label }}</span>`,
  styles: [`.status{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;font-size:11px;font-weight:800;text-transform:capitalize;background:#eef0f4;color:#5f687b}.status i{width:6px;height:6px;border-radius:50%;background:currentColor}.published{background:#eaf8f1;color:#16865c}.scheduled{background:#f0edff;color:#6551d8}.pending_approval{background:#fff5df;color:#a86a00}.approved{background:#eaf1ff;color:#2e63c7}.failed,.rejected{background:#ffeded;color:#ca3a47}.publishing{background:#e8f7fb;color:#087b91}`],
})
export class StatusBadgeComponent {
  @Input() status: SocialPostStatus = 'draft';
  get label() { return this.status.replaceAll('_', ' '); }
}

@Component({
  selector: 'sh-empty-state', standalone: true,
  template: `<div class="empty"><div class="empty__icon">✦</div><h3>{{ title }}</h3><p>{{ message }}</p><button *ngIf="action" type="button" class="sh-btn sh-btn--primary" (click)="actionClick.emit()">{{ action }}</button></div>`,
  imports: [CommonModule], styleUrls: ['../social-hub.scss'],
})
export class EmptyStateComponent { @Input() title = 'Nothing here yet'; @Input() message = 'New content will appear here.'; @Input() action = ''; @Output() actionClick = new EventEmitter<void>(); }

@Component({
  selector: 'sh-skeleton', standalone: true,
  template: `<div class="skeleton"><i></i><i></i><i></i></div>`,
  styles: [`.skeleton{display:grid;gap:12px;padding:24px}.skeleton i{height:18px;border-radius:8px;background:linear-gradient(90deg,#edf0f6,#f8f9fc,#edf0f6);background-size:220% 100%;animation:shine 1.2s infinite}.skeleton i:first-child{height:72px}.skeleton i:last-child{width:64%}@keyframes shine{to{background-position:-220% 0}}`],
})
export class SkeletonLoaderComponent {}

@Component({
  selector: 'sh-post-card', standalone: true,
  imports: [CommonModule, PlatformBadgeComponent, StatusBadgeComponent],
  template: `
    <article class="post-card" (click)="view.emit(post)">
      <div class="post-card__media" [class.empty]="!post.media.length">
        <img *ngIf="post.media[0]" [src]="post.media[0].thumbnailUrl" [alt]="post.media[0].name">
        <span *ngIf="!post.media.length">Aa</span>
      </div>
      <div class="post-card__body">
        <div class="sh-row sh-row--between"><div class="sh-badges"><sh-platform-badge *ngFor="let p of post.platforms" [platform]="p" [compact]="true"/></div><sh-status-badge [status]="post.status"/></div>
        <h3>{{ post.title }}</h3><p>{{ post.caption }}</p>
        <div class="post-card__meta"><span>{{ post.createdBy }}</span><span>{{ post.scheduledAt || post.createdAt | date:'dd MMM, h:mm a' }}</span></div>
      </div>
      <div class="post-card__actions">
        <button type="button" (click)="$event.stopPropagation(); edit.emit(post)">Edit</button>
        <button type="button" (click)="$event.stopPropagation(); duplicate.emit(post)">Duplicate</button>
        <button type="button" class="danger" (click)="$event.stopPropagation(); remove.emit(post)">Delete</button>
      </div>
    </article>`,
  styleUrls: ['../social-hub.scss'],
})
export class PostCardComponent {
  @Input({ required: true }) post!: SocialPost;
  @Output() view = new EventEmitter<SocialPost>(); @Output() edit = new EventEmitter<SocialPost>();
  @Output() duplicate = new EventEmitter<SocialPost>(); @Output() remove = new EventEmitter<SocialPost>();
}

@Component({
  selector: 'sh-account-card', standalone: true,
  imports: [CommonModule, PlatformBadgeComponent],
  template: `<article class="account-card">
    <div class="account-card__top"><div class="account-logo" [class.instagram]="account.platform==='instagram'">{{ account.platform==='linkedin'?'in':'◎' }}</div><div><sh-platform-badge [platform]="account.platform"/><h3>{{ account.accountName }}</h3><p>{{ account.accountHandle }}</p></div><span class="health" [class.ok]="account.status==='connected'">{{ account.status }}</span></div>
    <dl><div><dt>Connected by</dt><dd>{{ account.connectedBy || '—' }}</dd></div><div><dt>Last synchronized</dt><dd>{{ account.lastSyncedAt | date:'medium' }}</dd></div><div><dt>Connection health</dt><dd>{{ account.health | titlecase }}</dd></div></dl>
    <div class="permissions"><span *ngFor="let permission of account.permissions">✓ {{ permission }}</span></div>
    <div class="sh-row"><button class="sh-btn sh-btn--soft" (click)="test.emit(account)">Test connection</button><button class="sh-btn" [class.sh-btn--danger]="account.status==='connected'" (click)="toggle.emit(account)">{{ account.status==='connected'?'Disconnect':'Connect' }}</button></div>
  </article>`,
  styleUrls: ['../social-hub.scss'],
})
export class AccountCardComponent { @Input({ required: true }) account!: SocialAccount; @Output() toggle = new EventEmitter<SocialAccount>(); @Output() test = new EventEmitter<SocialAccount>(); }

@Component({
  selector: 'sh-media-uploader', standalone: true, imports: [CommonModule],
  template: `<label class="uploader" [class.dragging]="dragging" (dragover)="dragging=true;$event.preventDefault()" (dragleave)="dragging=false" (drop)="drop($event)">
    <input type="file" accept="image/*,video/*" multiple (change)="pick($event)"><span class="uploader__icon">⇧</span><strong>Drag and drop media here</strong><small>or click to browse · JPG, PNG, WEBP, MP4 up to 100 MB</small>
  </label>`,
  styleUrls: ['../social-hub.scss'],
})
export class MediaUploaderComponent {
  @Output() filesSelected = new EventEmitter<File[]>(); dragging = false;
  pick(e: Event) { this.filesSelected.emit(Array.from((e.target as HTMLInputElement).files || [])); }
  drop(e: DragEvent) { e.preventDefault(); this.dragging = false; this.filesSelected.emit(Array.from(e.dataTransfer?.files || [])); }
}

@Component({
  selector: 'sh-post-preview', standalone: true, imports: [CommonModule],
  template: `<div class="preview-wrap">
    <div class="preview-tabs"><button [class.active]="tab==='linkedin'" (click)="tab='linkedin'">LinkedIn</button><button [class.active]="tab==='instagram'" (click)="tab='instagram'">Instagram</button></div>
    <article class="social-preview" [class.instagram]="tab==='instagram'">
      <header><div class="preview-avatar">JT</div><div><strong>{{ tab==='linkedin'?'Jervix Technologies':'jervixtechnologies' }}</strong><small>{{ tab==='linkedin'?'2,836 followers · Just now':'Sponsored · Just now' }}</small></div><b>•••</b></header>
      <p>{{ caption || 'Your caption preview will appear here as you type.' }}</p>
      <p class="hashtags">{{ hashtagsText }}</p>
      <div *ngIf="media" class="preview-media"><img *ngIf="media.type==='image'" [src]="media.url || media.thumbnailUrl" alt="Post media preview"><div *ngIf="media.type==='video'" class="video">▶ Video preview</div></div>
      <div *ngIf="!media" class="preview-placeholder"><span>✦</span> Add media to make your post stand out</div>
      <a *ngIf="link">{{ link }}</a>
      <footer><span>♡ Like</span><span>○ Comment</span><span>↗ {{ tab==='linkedin'?'Repost':'Share' }}</span><span>⌑ Save</span></footer>
    </article>
  </div>`,
  styleUrls: ['../social-hub.scss'],
})
export class PostPreviewComponent {
  @Input() caption = ''; @Input() hashtags: string[] = []; @Input() link = ''; @Input() media?: SocialMedia; tab: SocialPlatform = 'linkedin';
  get hashtagsText() { return this.hashtags.map(h => `#${h.replace('#', '')}`).join(' '); }
}

@Component({
  selector: 'sh-subscription-lock', standalone: true, imports: [RouterModule],
  template: `<section class="lock">
    <div class="lock__icon">✦</div><span class="sh-kicker">PREMIUM ADD-ON</span><h1>Bring every social post into one workspace</h1>
    <p>Plan, approve and schedule LinkedIn and Instagram content with a workflow built for your whole organization.</p>
    <div class="lock__benefits"><span>✓ Visual content calendar</span><span>✓ Approval workflows</span><span>✓ Reusable media library</span><span>✓ Connected account health</span></div>
    <div class="lock__price"><strong>₹999</strong><span>/ organization / month</span></div>
    <div class="sh-row sh-row--center"><button class="sh-btn sh-btn--primary" (click)="activate.emit()">Activate Social Hub</button><button class="sh-btn sh-btn--soft" (click)="trial.emit()">Start free trial</button></div>
    <a routerLink="/app/organizations/support-tickets">Contact support</a>
  </section>`,
  styleUrls: ['../social-hub.scss'], outputs: ['activate', 'trial'],
})
export class SubscriptionLockComponent { activate = new EventEmitter<void>(); trial = new EventEmitter<void>(); }

