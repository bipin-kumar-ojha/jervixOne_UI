import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { combineLatest, map } from 'rxjs';
import { AccountCardComponent, PlatformBadgeComponent, SkeletonLoaderComponent, StatusBadgeComponent } from '../../components/social-hub-ui';
import { SocialHubMockService } from '../../services/social-hub-mock.service';

@Component({
  selector: 'app-social-hub-dashboard', standalone: true,
  imports: [CommonModule, RouterModule, AccountCardComponent, PlatformBadgeComponent, StatusBadgeComponent, SkeletonLoaderComponent],
  template: `
  <main class="sh-page">
    <header class="sh-header"><div><span class="sh-kicker">MARKETING / SOCIAL HUB</span><h1>Social Hub</h1><p>Plan, publish and manage your organization’s social media content.</p></div>
      <div class="sh-actions"><span class="premium-pill">✦ Premium Add-on · ₹999/month · Active</span><a class="sh-btn sh-btn--soft" routerLink="../calendar">View calendar</a><a class="sh-btn sh-btn--primary" routerLink="../create">＋ Create post</a></div></header>
    <ng-container *ngIf="vm$ | async as vm; else loading">
      <section class="sh-grid sh-grid--3">
        <article *ngFor="let card of cards(vm.summary)" class="sh-card summary-card" (click)="open(card.route)"><div class="sh-row sh-row--between"><div class="summary-card__icon">{{ card.icon }}</div><strong>{{ card.value }}</strong></div><h3>{{ card.label }}</h3><p>{{ card.note }}</p></article>
      </section>
      <section class="sh-grid sh-grid--2" style="margin-top:18px">
        <article class="sh-card"><div class="sh-card__header"><h2>Publishing pulse</h2><span class="muted">Last 7 days</span></div><div class="sh-card__body"><div class="chart"><div class="chart__bar" *ngFor="let bar of chart" [style.height.%]="bar.value"><span>{{bar.day}}</span></div></div></div></article>
        <article class="sh-card"><div class="sh-card__header"><h2>Quick actions</h2><span class="muted">Keep momentum</span></div><div class="sh-card__body sh-grid sh-grid--2">
          <a class="sh-btn sh-btn--soft" routerLink="../create">✦ Create new post</a><a class="sh-btn sh-btn--soft" routerLink="../media-library">⇧ Upload media</a><a class="sh-btn sh-btn--soft" routerLink="../accounts">＋ Connect account</a><a class="sh-btn sh-btn--soft" routerLink="../approvals">✓ Review posts</a>
        </div></article>
      </section>
      <section style="margin-top:18px"><div class="sh-row sh-row--between" style="margin-bottom:12px"><h2>Connected accounts</h2><a routerLink="../accounts">Manage accounts</a></div><div class="sh-grid sh-grid--2"><sh-account-card *ngFor="let a of vm.accounts" [account]="a"/></div></section>
      <section class="sh-grid sh-grid--2" style="margin-top:18px">
        <article class="sh-card"><div class="sh-card__header"><h2>Upcoming scheduled posts</h2><a routerLink="../posts">View all</a></div><div class="sh-table-wrap"><table class="sh-table"><tbody><tr *ngFor="let post of vm.upcoming"><td><img *ngIf="post.media[0]" class="thumb" [src]="post.media[0].thumbnailUrl"></td><td><strong>{{post.title}}</strong><br><span class="muted">{{post.caption | slice:0:48}}…</span></td><td><sh-platform-badge *ngFor="let p of post.platforms" [platform]="p" [compact]="true"/></td><td>{{post.scheduledAt | date:'MMM d, h:mm a'}}</td><td><sh-status-badge [status]="post.status"/></td></tr></tbody></table></div></article>
        <article class="sh-card"><div class="sh-card__header"><h2>Recent activity</h2><span class="muted">Your team</span></div><div class="sh-card__body activity"><div class="activity__item" *ngFor="let item of activity"><span class="activity__icon">{{item.icon}}</span><div><strong>{{item.title}}</strong><p>{{item.text}}</p></div><time>{{item.time}}</time></div></div></article>
      </section>
    </ng-container><ng-template #loading><section class="sh-card"><sh-skeleton/></section></ng-template>
  </main>`,
  styleUrls: ['../../social-hub.scss'],
})
export class SocialHubDashboardComponent {
  private service = inject(SocialHubMockService); private router = inject(Router);
  vm$ = combineLatest([this.service.getDashboardSummary(), this.service.posts$, this.service.accounts$]).pipe(map(([summary, posts, accounts]) => ({ summary, accounts, upcoming: posts.filter(p => p.status === 'scheduled' || p.status === 'pending_approval').slice(0, 4) })));
  chart = [{day:'Thu',value:35},{day:'Fri',value:62},{day:'Sat',value:20},{day:'Sun',value:45},{day:'Mon',value:82},{day:'Tue',value:58},{day:'Wed',value:72}];
  activity = [{icon:'✦',title:'Post scheduled',text:'Ananya scheduled Product launch',time:'12m'},{icon:'✓',title:'Post approved',text:'Arjun approved Hiring announcement',time:'1h'},{icon:'↗',title:'Post published',text:'Employee achievement went live',time:'Yesterday'},{icon:'!',title:'Publishing failed',text:'Instagram token needs attention',time:'2d'}];
  cards(s: Record<string, number>) { return [{label:'Published posts',value:s['published'],icon:'↗',note:'Live across social channels',route:'published'},{label:'Scheduled posts',value:s['scheduled'],icon:'◷',note:'Ready for upcoming dates',route:'scheduled'},{label:'Draft posts',value:s['draft'],icon:'✎',note:'Ideas waiting for polish',route:'draft'},{label:'Pending approval',value:s['pending'],icon:'✓',note:'Ready for manager review',route:'pending_approval'},{label:'Failed posts',value:s['failed'],icon:'!',note:'Action may be required',route:'failed'},{label:'Connected accounts',value:s['accounts'],icon:'◎',note:'LinkedIn and Instagram',route:'accounts'}]; }
  open(route: string) { this.router.navigate(route === 'accounts' ? ['/app/social-hub/accounts'] : ['/app/social-hub/posts'], { queryParams: route === 'accounts' ? {} : { status: route } }); }
}
