import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlertService } from '../../../../core/services/alert.service';
import { MediaUploaderComponent } from '../../components/social-hub-ui';
import { SocialMedia } from '../../models/social-hub.models';
import { SocialHubMockService } from '../../services/social-hub-mock.service';

@Component({
  selector:'app-social-media-library', standalone:true, imports:[CommonModule,FormsModule,MediaUploaderComponent],
  template:`<main class="sh-page"><header class="sh-header"><div><span class="sh-kicker">SOCIAL HUB / ASSETS</span><h1>Media library</h1><p>Manage reusable images and videos for social posts.</p></div><label class="sh-btn sh-btn--primary">⇧ Upload media<input hidden type="file" multiple accept="image/*,video/*" (change)="pick($event)"></label></header>
    <ng-container *ngIf="service.media$ | async as media"><section class="sh-grid sh-grid--4"><article class="sh-card summary-card"><strong>{{media.length}}</strong><h3>Total files</h3><p>Reusable brand assets</p></article><article class="sh-card summary-card"><strong>{{count(media,'image')}}</strong><h3>Images</h3><p>JPG, PNG and WEBP</p></article><article class="sh-card summary-card"><strong>{{count(media,'video')}}</strong><h3>Videos</h3><p>MP4 and MOV</p></article><article class="sh-card summary-card"><strong>38%</strong><h3>Storage used</h3><div class="storage"><i></i></div></article></section>
    <section class="sh-card" style="margin-top:18px"><div class="sh-card__body"><sh-media-uploader (filesSelected)="upload($event)"/></div></section>
    <div class="filters" style="margin-top:18px"><input class="sh-input" [(ngModel)]="search" placeholder="Search media…"><select class="sh-select" [(ngModel)]="type"><option value="">All file types</option><option value="image">Images</option><option value="video">Videos</option></select><button *ngIf="selected.size" class="sh-btn sh-btn--danger" (click)="bulkDelete()">Delete selected ({{selected.size}})</button></div>
    <div class="sh-grid sh-grid--4"><article *ngFor="let item of filtered(media)" class="media-card" [class.selected]="selected.has(item.id)"><input class="media-check" type="checkbox" [checked]="selected.has(item.id)" (change)="toggle(item.id)"><img [src]="item.thumbnailUrl" [alt]="item.name"><div class="media-card__body"><h3>{{item.name}}</h3><p>{{item.type | titlecase}} · {{item.size}} · {{item.dimensions || item.duration}}</p><p>{{item.uploadedBy}} · {{item.uploadedAt | date:'dd MMM yyyy'}}</p><div class="sh-row"><button class="sh-btn" (click)="preview(item)">Preview</button><button class="sh-btn sh-btn--danger" (click)="remove(item)">Delete</button></div></div></article></div></ng-container></main>`,
  styleUrls:['../../social-hub.scss']
})
export class MediaLibraryComponent {
  service=inject(SocialHubMockService);private alerts=inject(AlertService);search='';type='';selected=new Set<string>();
  count(m:SocialMedia[],t:string){return m.filter(x=>x.type===t).length;} filtered(m:SocialMedia[]){return m.filter(x=>(!this.type||x.type===this.type)&&x.name.toLowerCase().includes(this.search.toLowerCase()));}
  pick(e:Event){this.upload(Array.from((e.target as HTMLInputElement).files||[]));} upload(files:File[]){files.forEach(f=>this.service.uploadMedia(f).subscribe(()=>this.alerts.success('Upload complete',`${f.name} is ready to use.`)));}
  toggle(id:string){this.selected.has(id)?this.selected.delete(id):this.selected.add(id);}
  preview(item:SocialMedia){this.alerts.success(item.name,`${item.type.toUpperCase()} · ${item.size} · Used in ${item.usageCount} posts`);}
  async remove(item:SocialMedia){if(await this.alerts.confirm('Delete media?',`${item.name} will be removed from this mock library.`,'Delete'))this.service.deleteMedia([item.id]).subscribe(()=>this.alerts.success('Media deleted'));}
  async bulkDelete(){if(await this.alerts.confirm('Delete selected media?',`${this.selected.size} files will be removed.`,'Delete all'))this.service.deleteMedia([...this.selected]).subscribe(()=>{this.selected.clear();this.alerts.success('Selected media deleted');});}
}
