import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AlertService } from '../../../../core/services/alert.service';
import { SocialPost } from '../../models/social-hub.models';
import { SocialHubMockService } from '../../services/social-hub-mock.service';

@Component({
  selector: 'app-content-calendar', standalone: true, imports: [CommonModule, FormsModule, RouterModule],
  template: `<main class="sh-page"><header class="sh-header"><div><span class="sh-kicker">SOCIAL HUB / PLANNER</span><h1>Content calendar</h1><p>See every campaign, post and publishing moment in one place.</p></div><a class="sh-btn sh-btn--primary" routerLink="../create">＋ Create post</a></header>
    <div class="sh-card"><div class="sh-card__header"><div class="sh-actions"><button class="sh-btn" (click)="move(-1)">‹</button><button class="sh-btn" (click)="today()">Today</button><button class="sh-btn" (click)="move(1)">›</button><h2>{{cursor | date:'MMMM yyyy'}}</h2></div><div class="sh-actions"><select class="sh-select" [(ngModel)]="platform"><option value="">All platforms</option><option value="linkedin">LinkedIn</option><option value="instagram">Instagram</option></select><div class="view-toggle"><button *ngFor="let v of ['month','week','list']" [class.active]="view===v" (click)="view=v">{{v | titlecase}}</button></div></div></div>
      <div class="sh-card__body"><div class="legend"><span>● Draft</span><span>● Pending approval</span><span>● Scheduled</span><span>● Published</span><span>● Failed</span></div>
      <ng-container *ngIf="service.posts$ | async as posts"><div class="calendar" *ngIf="view!=='list'"><div class="calendar__head" *ngFor="let d of week">{{d}}</div><button type="button" class="calendar__day" *ngFor="let day of days" [class.muted]="!day.current" (click)="create(day.date)"><span class="calendar__date">{{day.date | date:'d'}}</span><span class="calendar__event" *ngFor="let post of events(posts,day.date)" [class]="post.status" (click)="details(post,$event)">{{post.platforms[0]==='linkedin'?'in':'◎'}} {{post.scheduledAt | date:'h:mm a'}} · {{post.title}}</span></button></div>
      <div class="calendar-list" *ngIf="view==='list'"><article *ngFor="let post of filtered(posts)" (click)="details(post,$event)"><time>{{post.scheduledAt || post.publishedAt | date:'EEE, MMM d · h:mm a'}}</time><div><strong>{{post.title}}</strong><p>{{post.caption}}</p></div><span>{{post.status | titlecase}}</span></article></div></ng-container></div></div></main>`,
  styleUrls: ['../../social-hub.scss'],
  styles: [`.view-toggle{display:flex;background:#f0f2f6;border-radius:9px;padding:3px}.view-toggle button{border:0;background:none;padding:8px 10px;border-radius:7px;font-weight:700;color:#707b90}.view-toggle button.active{background:#fff;color:#3f5dc9}.legend{display:flex;gap:18px;flex-wrap:wrap;color:#748096;font-size:11px;margin-bottom:16px}.calendar__day{border-left:0;border-bottom:0;text-align:left;cursor:pointer}.calendar__event.pending_approval{background:#fff4dc;border-color:#e5a22b}.calendar__event.published{background:#e8f7ef;border-color:#2a9b70}.calendar__event.failed{background:#fff0f0;border-color:#d64c56}.calendar-list{display:grid;gap:10px}.calendar-list article{display:grid;grid-template-columns:180px 1fr auto;gap:15px;padding:15px;border:1px solid #e4e8ef;border-radius:11px;cursor:pointer}.calendar-list p{margin:5px 0;color:#7e899d;font-size:12px}@media(max-width:700px){.calendar-list article{grid-template-columns:1fr}.sh-card__header{align-items:flex-start;flex-direction:column}}`],
})
export class ContentCalendarComponent {
  service=inject(SocialHubMockService); private router=inject(Router); private alerts=inject(AlertService);
  cursor=new Date(2026,7,1); view='month'; platform=''; week=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  get days(){const start=new Date(this.cursor.getFullYear(),this.cursor.getMonth(),1);start.setDate(start.getDate()-start.getDay());return Array.from({length:42},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return{date:d,current:d.getMonth()===this.cursor.getMonth()};});}
  move(n:number){this.cursor=new Date(this.cursor.getFullYear(),this.cursor.getMonth()+n,1);} today(){this.cursor=new Date();}
  filtered(posts:SocialPost[]){return posts.filter(p=>(p.scheduledAt||p.publishedAt)&&(!this.platform||p.platforms.includes(this.platform as any)));}
  events(posts:SocialPost[],date:Date){return this.filtered(posts).filter(p=>{const d=new Date(p.scheduledAt||p.publishedAt!);return d.toDateString()===date.toDateString();});}
  create(date:Date){this.router.navigate(['/app/social-hub/create'],{queryParams:{date:this.localDate(date)}});}
  details(post:SocialPost,e:Event){e.stopPropagation();this.alerts.success(post.title,`${post.status.replace('_',' ')} · ${post.caption}`);}
  private localDate(d:Date){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
}

