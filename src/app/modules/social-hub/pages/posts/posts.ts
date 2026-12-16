import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AlertService } from '../../../../core/services/alert.service';
import { EmptyStateComponent, PlatformBadgeComponent, PostCardComponent, StatusBadgeComponent } from '../../components/social-hub-ui';
import { SocialPost, SocialPostStatus } from '../../models/social-hub.models';
import { SocialHubMockService } from '../../services/social-hub-mock.service';

@Component({
  selector: 'app-social-posts', standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, EmptyStateComponent, PostCardComponent, PlatformBadgeComponent, StatusBadgeComponent],
  template: `<main class="sh-page">
    <header class="sh-header"><div><span class="sh-kicker">SOCIAL HUB / CONTENT</span><h1>Posts</h1><p>Manage drafts, scheduled posts and publishing history.</p></div><a class="sh-btn sh-btn--primary" routerLink="../create">＋ Create post</a></header>
    <div class="tabs"><button *ngFor="let t of tabs" [class.active]="status===t.value" (click)="status=t.value">{{t.label}}</button></div>
    <div class="filters"><input class="sh-input" [(ngModel)]="search" placeholder="Search title, caption or creator…"><select class="sh-select" [(ngModel)]="platform"><option value="">All platforms</option><option value="linkedin">LinkedIn</option><option value="instagram">Instagram</option></select><select class="sh-select" [(ngModel)]="campaign"><option value="">All campaigns</option><option>Product Launch</option><option>People & Culture</option><option>Hiring 2026</option></select><button class="sh-btn" (click)="clear()">Clear filters</button><button class="sh-btn" [class.sh-btn--primary]="view==='grid'" (click)="view='grid'">▦</button><button class="sh-btn" [class.sh-btn--primary]="view==='table'" (click)="view='table'">☷</button></div>
    <ng-container *ngIf="posts$ | async as posts">
      <sh-empty-state *ngIf="!filtered(posts).length" title="No posts found" message="Try another filter or create your first social post." action="Create post" (actionClick)="goCreate()"/>
      <div *ngIf="view==='grid' && filtered(posts).length" class="sh-grid sh-grid--3"><sh-post-card *ngFor="let post of filtered(posts)" [post]="post" (view)="selected=$event" (edit)="selected=$event" (duplicate)="duplicate($event)" (remove)="remove($event)"/></div>
      <div *ngIf="view==='table' && filtered(posts).length" class="sh-card sh-table-wrap"><table class="sh-table"><thead><tr><th>Post</th><th>Platforms</th><th>Status</th><th>Created by</th><th>Created</th><th>Scheduled</th><th>Actions</th></tr></thead><tbody><tr *ngFor="let post of filtered(posts)"><td><div class="sh-row"><img *ngIf="post.media[0]" class="thumb" [src]="post.media[0].thumbnailUrl"><div><strong>{{post.title}}</strong><br><span class="muted">{{post.caption | slice:0:42}}…</span></div></div></td><td><sh-platform-badge *ngFor="let p of post.platforms" [platform]="p" [compact]="true"/></td><td><sh-status-badge [status]="post.status"/></td><td>{{post.createdBy}}</td><td>{{post.createdAt | date:'dd MMM yyyy'}}</td><td>{{post.scheduledAt ? (post.scheduledAt | date:'dd MMM, h:mm a') : '—'}}</td><td><button class="sh-btn" (click)="selected=post">View</button></td></tr></tbody></table></div>
      <div class="pagination" *ngIf="filtered(posts).length"><span>Showing {{filtered(posts).length}} posts</span><div><button class="sh-btn" disabled>Previous</button><button class="sh-btn sh-btn--primary">1</button><button class="sh-btn" disabled>Next</button></div></div>
    </ng-container>
    <div class="drawer-backdrop" *ngIf="selected" (click)="selected=undefined"></div><aside class="drawer" *ngIf="selected as post"><button class="drawer__close" (click)="selected=undefined">×</button><span class="sh-kicker">POST DETAILS</span><h2>{{post.title}}</h2><div class="sh-badges"><sh-platform-badge *ngFor="let p of post.platforms" [platform]="p"/><sh-status-badge [status]="post.status"/></div><img *ngIf="post.media[0]" class="details-media" [src]="post.media[0].url || post.media[0].thumbnailUrl"><h4>Caption</h4><p>{{post.caption}}</p><p class="hashtags">{{hashtagText(post)}}</p><a *ngIf="post.link" [href]="post.link">{{post.link}}</a><div class="details-grid"><span><small>Created by</small><b>{{post.createdBy}}</b></span><span><small>Approved by</small><b>{{post.approvedBy || '—'}}</b></span><span><small>Scheduled</small><b>{{post.scheduledAt | date:'medium'}}</b></span><span><small>Published</small><b>{{post.publishedAt | date:'medium'}}</b></span></div><p class="failure" *ngIf="post.failureReason">{{post.failureReason}}</p><h3>Activity timeline</h3><div class="timeline"><div class="timeline__item" *ngFor="let h of post.approvalHistory"><strong>{{h.action}}</strong><p>{{h.performedBy}} · {{h.performedAt | date:'medium'}}</p><small>{{h.comment}}</small></div></div><div class="sh-actions"><button *ngIf="post.status==='failed'" class="sh-btn sh-btn--primary" (click)="change(post,'publishing')">Retry publishing</button><button *ngIf="post.status==='draft'" class="sh-btn sh-btn--primary" (click)="change(post,'pending_approval')">Submit for approval</button><button class="sh-btn" (click)="duplicate(post)">Duplicate</button><button class="sh-btn sh-btn--danger" (click)="remove(post)">Delete</button></div></aside>
  </main>`,
  styleUrls: ['../../social-hub.scss'],
  styles: [`.pagination{display:flex;justify-content:space-between;align-items:center;color:#7e899d;font-size:12px;margin-top:18px}.details-media{width:100%;max-height:270px;object-fit:cover;border-radius:13px;margin:20px 0}.hashtags{color:#3d60c4}.details-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:20px 0}.details-grid span{display:grid;background:#f6f7fa;padding:12px;border-radius:9px}.details-grid small{color:#8993a6}.failure{background:#fff0f1;color:#bd3642;padding:12px;border-radius:9px}`],
})
export class PostsComponent {
  service = inject(SocialHubMockService); private alerts = inject(AlertService); private router = inject(Router);
  posts$ = this.service.posts$; selected?: SocialPost; search=''; platform=''; campaign=''; status=''; view: 'grid'|'table'='grid';
  tabs = [{label:'All',value:''},{label:'Draft',value:'draft'},{label:'Pending approval',value:'pending_approval'},{label:'Approved',value:'approved'},{label:'Scheduled',value:'scheduled'},{label:'Published',value:'published'},{label:'Failed',value:'failed'},{label:'Rejected',value:'rejected'}];
  filtered(posts: SocialPost[]) { const q=this.search.toLowerCase(); return posts.filter(p => (!this.status || p.status===this.status) && (!this.platform || p.platforms.includes(this.platform as any)) && (!this.campaign || p.campaign===this.campaign) && (!q || `${p.title} ${p.caption} ${p.createdBy}`.toLowerCase().includes(q))); }
  clear(){this.search='';this.platform='';this.campaign='';this.status='';}
  hashtagText(p: SocialPost){return p.hashtags.map(h=>`#${h}`).join(' ');}
  goCreate(){this.router.navigate(['/app/social-hub/create']);}
  duplicate(post: SocialPost){this.service.duplicatePost(post.id).subscribe(()=>this.alerts.success('Post duplicated','A new draft has been created.'));}
  async remove(post: SocialPost){if(await this.alerts.confirm('Delete this post?', 'This mock action removes it from the current session.', 'Delete')) this.service.deletePost(post.id).subscribe(()=>{this.selected=undefined;this.alerts.success('Post deleted');});}
  change(post:SocialPost,status:SocialPostStatus){this.service.updateStatus(post.id,status).subscribe(()=>{this.selected=undefined;this.alerts.success('Post updated');});}
}
