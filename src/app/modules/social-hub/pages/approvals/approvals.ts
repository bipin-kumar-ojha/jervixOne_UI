import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { AlertService } from '../../../../core/services/alert.service';
import { PlatformBadgeComponent, StatusBadgeComponent } from '../../components/social-hub-ui';
import { SocialPost, SocialPostStatus } from '../../models/social-hub.models';
import { SocialHubMockService } from '../../services/social-hub-mock.service';

@Component({
  selector:'app-social-approvals',standalone:true,imports:[CommonModule,PlatformBadgeComponent,StatusBadgeComponent],
  template:`<main class="sh-page"><header class="sh-header"><div><span class="sh-kicker">SOCIAL HUB / WORKFLOW</span><h1>Approval center</h1><p>Review content, give clear feedback and keep publishing on track.</p></div><span class="premium-pill">Marketing Manager access</span></header>
  <div class="tabs"><button *ngFor="let t of tabs" [class.active]="tab===t.value" (click)="tab=t.value">{{t.label}}</button></div>
  <ng-container *ngIf="service.posts$|async as posts"><div class="sh-grid sh-grid--2"><article class="approval sh-card" *ngFor="let post of filtered(posts)"><div class="approval__media"><img *ngIf="post.media[0]" [src]="post.media[0].thumbnailUrl"><span *ngIf="!post.media[0]">Aa</span></div><div class="approval__body"><div class="sh-row sh-row--between"><div class="sh-badges"><sh-platform-badge *ngFor="let p of post.platforms" [platform]="p" [compact]="true"/></div><sh-status-badge [status]="post.status"/></div><h3>{{post.title}}</h3><p>{{post.caption}}</p><dl><div><dt>Submitted by</dt><dd>{{post.createdBy}}</dd></div><div><dt>Scheduled for</dt><dd>{{post.scheduledAt | date:'medium'}}</dd></div></dl><details><summary>Approval history</summary><div class="timeline"><div class="timeline__item" *ngFor="let h of post.approvalHistory"><strong>{{h.action}}</strong><p>{{h.performedBy}} · {{h.performedAt|date:'medium'}}</p></div></div></details><div class="sh-actions" *ngIf="post.status==='pending_approval'"><button class="sh-btn sh-btn--primary" (click)="action(post,'approved')">✓ Approve</button><button class="sh-btn sh-btn--danger" (click)="feedback(post,'rejected')">Reject</button><button class="sh-btn" (click)="feedback(post,'draft')">Request changes</button></div></div></article></div><div *ngIf="!filtered(posts).length" class="sh-card"><div class="empty"><div class="empty__icon">✓</div><h3>All caught up</h3><p>There are no posts in this approval queue.</p></div></div></ng-container></main>`,
  styleUrls:['../../social-hub.scss'],
  styles:[`.approval{display:grid;grid-template-columns:160px 1fr;overflow:hidden}.approval__media{background:#eef1f6;min-height:240px;display:grid;place-items:center;font-size:40px;font-weight:800;color:#929caf}.approval__media img{width:100%;height:100%;object-fit:cover}.approval__body{padding:20px}.approval__body h3{margin:15px 0 7px}.approval__body>p{color:#6f7a8f;line-height:1.5}.approval dl{display:grid;grid-template-columns:1fr 1fr;gap:10px}.approval dl div{background:#f7f8fb;padding:10px;border-radius:8px}.approval dt{font-size:10px;color:#8b95a8}.approval dd{margin:4px 0 0;font-size:12px;font-weight:700}summary{cursor:pointer;font-weight:700;font-size:12px;margin:14px 0}@media(max-width:650px){.approval{grid-template-columns:1fr}.approval__media{height:180px;min-height:0}}`]
})
export class ApprovalsComponent{
  service=inject(SocialHubMockService);private alerts=inject(AlertService);tab='pending';tabs=[{label:'Pending my approval',value:'pending'},{label:'Submitted by me',value:'submitted'},{label:'Approved',value:'approved'},{label:'Rejected',value:'rejected'}];
  filtered(p:SocialPost[]){if(this.tab==='pending')return p.filter(x=>x.status==='pending_approval');if(this.tab==='submitted')return p.filter(x=>x.createdBy==='You'||x.createdBy==='Ananya Sharma');return p.filter(x=>x.status===this.tab);}
  action(p:SocialPost,s:SocialPostStatus){this.service.updateStatus(p.id,s).subscribe(()=>this.alerts.success('Post approved','It is ready for publishing.'));}
  async feedback(p:SocialPost,s:SocialPostStatus){const comment=await this.alerts.prompt(s==='rejected'?'Reject post':'Request changes','Add required feedback for the creator');if(comment)this.service.updateStatus(p.id,s,comment).subscribe(()=>this.alerts.success(s==='rejected'?'Post rejected':'Changes requested','The creator has been notified in this demo.'));}
}

