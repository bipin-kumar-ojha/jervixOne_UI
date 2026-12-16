import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AlertService } from '../../../core/services/alert.service';
import { SubscriptionLockComponent } from '../components/social-hub-ui';
import { SocialHubMockService } from '../services/social-hub-mock.service';

@Component({
  selector: 'app-social-hub-shell', standalone: true,
  imports: [CommonModule, RouterModule, SubscriptionLockComponent],
  template: `
    <div class="hub-shell">
      <nav class="hub-nav" aria-label="Social Hub navigation">
        <a routerLink="dashboard" routerLinkActive="active">Overview</a><a routerLink="create" routerLinkActive="active">Create</a>
        <a routerLink="posts" routerLinkActive="active">Posts</a><a routerLink="calendar" routerLinkActive="active">Calendar</a>
        <a routerLink="media-library" routerLinkActive="active">Media</a><a routerLink="approvals" routerLinkActive="active">Approvals</a>
        <a routerLink="accounts" routerLinkActive="active">Accounts</a><a routerLink="settings" routerLinkActive="active">Settings</a>
        <span>✦ Premium</span>
      </nav>
      <ng-container *ngIf="service.subscription$ | async as plan">
        <router-outlet *ngIf="plan.status==='active' || plan.status==='trial'; else locked"/>
        <ng-template #locked><sh-subscription-lock (activate)="activate()" (trial)="activate()"/></ng-template>
      </ng-container>
    </div>`,
  styles: [`.hub-shell{min-height:100%;background:#f6f7fb}.hub-nav{height:54px;display:flex;align-items:center;gap:3px;padding:0 28px;background:#fff;border-bottom:1px solid #e5e9f0;overflow:auto}.hub-nav a{height:54px;display:flex;align-items:center;padding:0 12px;color:#6e798e;text-decoration:none;font-size:12px;font-weight:750;white-space:nowrap;border-bottom:2px solid transparent}.hub-nav a.active{color:#405ed0;border-color:#405ed0}.hub-nav span{margin-left:auto;background:#f2edff;color:#6847bd;padding:6px 9px;border-radius:8px;font-size:10px;font-weight:800;white-space:nowrap}@media(max-width:760px){.hub-nav{padding:0 12px}.hub-nav span{display:none}}`],
})
export class SocialHubShellComponent {
  service = inject(SocialHubMockService); private alerts = inject(AlertService);
  activate() { this.service.activateSubscription().subscribe(() => this.alerts.success('Social Hub activated', 'Your premium workspace is ready.')); }
}

