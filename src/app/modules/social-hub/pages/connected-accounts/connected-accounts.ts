import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { AlertService } from '../../../../core/services/alert.service';
import { AccountCardComponent } from '../../components/social-hub-ui';
import { SocialAccount } from '../../models/social-hub.models';
import { SocialHubMockService } from '../../services/social-hub-mock.service';

@Component({
 selector:'app-social-accounts',standalone:true,imports:[CommonModule,AccountCardComponent],
 template:`<main class="sh-page"><header class="sh-header"><div><span class="sh-kicker">SOCIAL HUB / INTEGRATIONS</span><h1>Connected accounts</h1><p>Control the social profiles your team can publish to.</p></div><button class="sh-btn sh-btn--primary" (click)="connect('linkedin')">＋ Connect account</button></header>
 <div class="info-banner"><span>i</span><div><strong>Administrator access required</strong><p>Only organization administrators can connect or disconnect social accounts.</p></div></div>
 <div class="sh-grid sh-grid--2" *ngIf="service.accounts$|async as accounts"><sh-account-card *ngFor="let account of accounts" [account]="account" (toggle)="toggle($event)" (test)="test($event)"/></div>
 <section class="sh-card security"><div class="sh-card__header"><h2>Connection security</h2><span class="premium-pill">OAuth protected</span></div><div class="sh-card__body sh-grid sh-grid--4"><div><b>⌁</b><strong>Credentials stay private</strong><p>Your passwords are never stored in JervixOne.</p></div><div><b>⌾</b><strong>Encrypted tokens</strong><p>OAuth tokens are represented as encrypted.</p></div><div><b>✓</b><strong>Scoped permissions</strong><p>Only requested publishing permissions are used.</p></div><div><b>↺</b><strong>Revoke anytime</strong><p>Disconnect access from either platform.</p></div></div></section></main>`,
 styleUrls:['../../social-hub.scss'],
 styles:[`.info-banner{display:flex;gap:13px;padding:16px 18px;border:1px solid #cfdafb;background:#eef3ff;border-radius:13px;margin-bottom:18px}.info-banner>span{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#4867d5;color:#fff;font-weight:800}.info-banner p{margin:4px 0 0;color:#60708e;font-size:12px}.security{margin-top:18px}.security .sh-card__body>div{display:grid;gap:7px}.security b{font-size:24px;color:#4865d2}.security p{font-size:12px;color:#7e899d;margin:0}`]
})
export class ConnectedAccountsComponent{
 service=inject(SocialHubMockService);private alerts=inject(AlertService);
 async connect(platform:'linkedin'|'instagram'){if(await this.alerts.confirm(`Connect ${platform}?`,'You would be redirected to grant profile and publishing permissions. No real OAuth request will be made.','Continue'))this.service.connectAccount(platform).subscribe(()=>this.alerts.success('Account connected','Mock authorization completed successfully.'));}
 async toggle(a:SocialAccount){if(a.status!=='connected'){this.connect(a.platform);return;}if(await this.alerts.confirm('Disconnect account?',`Scheduled posts for ${a.accountName} may not publish.`,'Disconnect'))this.service.disconnectAccount(a.id).subscribe(()=>this.alerts.success('Account disconnected'));}
 test(a:SocialAccount){this.alerts.success('Connection is healthy',`${a.accountName} responded successfully to the mock test.`);}
}

