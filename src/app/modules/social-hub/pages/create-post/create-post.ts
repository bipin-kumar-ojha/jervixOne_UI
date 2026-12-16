import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertService } from '../../../../core/services/alert.service';
import { MediaUploaderComponent, PostPreviewComponent } from '../../components/social-hub-ui';
import { SocialMedia, SocialPlatform, SocialPostStatus } from '../../models/social-hub.models';
import { SocialHubMockService } from '../../services/social-hub-mock.service';

@Component({
  selector: 'app-create-social-post', standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MediaUploaderComponent, PostPreviewComponent],
  template: `<main class="sh-page">
    <header class="sh-header"><div><span class="sh-kicker">SOCIAL HUB / COMPOSER</span><h1>Create post</h1><p>Create and publish content across your connected social media accounts.</p></div><span class="premium-pill">{{savedState}}</span></header>
    <div class="sh-grid composer">
      <form class="sh-card" [formGroup]="form" (ngSubmit)="submit('draft')"><div class="sh-card__body sh-grid">
        <div class="form-group"><label>Publish to *</label><div class="platform-options"><button type="button" [class.selected]="platforms.includes('linkedin')" (click)="togglePlatform('linkedin')"><b>in</b> LinkedIn</button><button type="button" [class.selected]="platforms.includes('instagram')" (click)="togglePlatform('instagram')"><b>◎</b> Instagram</button><button type="button" (click)="selectAll()">Select all</button></div><span class="sh-error" *ngIf="submitted && !platforms.length">Choose at least one platform.</span></div>
        <div class="form-group"><label for="post-title">Internal post title</label><input id="post-title" class="sh-input" formControlName="title" placeholder="e.g. August product launch"><small>Only visible inside JervixOne.</small></div>
        <div class="form-group"><div class="sh-row sh-row--between"><label for="caption">Caption *</label><small>{{form.value.caption?.length || 0}} / 2,200</small></div><textarea id="caption" rows="7" class="sh-textarea" formControlName="caption" placeholder="What would you like to share?"></textarea><div class="sh-row"><button type="button" class="sh-btn sh-btn--soft" (click)="append(' ✨')">☺ Emoji</button><button type="button" class="sh-btn sh-btn--soft" (click)="append(' #JervixOne')"># Hashtag</button></div></div>
        <div class="form-group"><label for="hashtags">Hashtags</label><input id="hashtags" class="sh-input" formControlName="hashtagInput" placeholder="Type a hashtag and press Enter" (keydown.enter)="addHashtag($event)"><div class="sh-badges"><button type="button" *ngFor="let tag of hashtags" class="tag" (click)="removeTag(tag)">#{{tag}} ×</button></div></div>
        <div class="form-group"><label for="link">Website link</label><input id="link" type="url" class="sh-input" formControlName="link" placeholder="https://example.com"><span class="sh-error" *ngIf="form.controls.link.invalid">Enter a valid URL beginning with http:// or https://.</span></div>
        <div class="form-group"><label>Media</label><sh-media-uploader (filesSelected)="upload($event)"/><div class="selected-media" *ngIf="media"><img [src]="media.thumbnailUrl"><div><strong>{{media.name}}</strong><small>{{media.size}} · Ready</small></div><button type="button" (click)="media=undefined">Remove</button></div></div>
        <div class="sh-grid sh-grid--2"><div class="form-group"><label>Publishing option</label><select class="sh-select" formControlName="publishing"><option value="now">Publish now</option><option value="later">Schedule for later</option></select></div><div class="form-group"><label>Approval workflow</label><select class="sh-select" formControlName="approval"><option value="approval">Submit for approval</option><option value="direct">Publish directly</option></select></div></div>
        <div class="sh-grid sh-grid--3" *ngIf="form.value.publishing==='later'"><div class="form-group"><label>Date *</label><input type="date" class="sh-input" formControlName="date"></div><div class="form-group"><label>Time *</label><input type="time" class="sh-input" formControlName="time"></div><div class="form-group"><label>Time zone</label><select class="sh-select" formControlName="timezone"><option>Asia/Kolkata</option><option>UTC</option></select></div></div>
        <div class="sh-grid sh-grid--2"><div class="form-group"><label>Campaign tag</label><select class="sh-select" formControlName="campaign"><option value="">No campaign</option><option>Product Launch</option><option>People & Culture</option><option>Hiring 2026</option></select></div><div class="form-group"><label>First comment <small>(coming soon)</small></label><input class="sh-input" disabled placeholder="Available in a future update"></div></div>
      </div><div class="composer-actions"><button class="sh-btn" type="button" (click)="submit('draft')">Save draft</button><button class="sh-btn sh-btn--soft" type="button" (click)="submit('pending_approval')">Submit for approval</button><button class="sh-btn sh-btn--primary" type="button" (click)="submit(form.value.publishing==='later'?'scheduled':'published')">{{form.value.publishing==='later'?'Schedule':'Publish now'}}</button></div></form>
      <aside><sh-post-preview [caption]="form.value.caption || ''" [hashtags]="hashtags" [link]="form.value.link || ''" [media]="media"/></aside>
    </div>
  </main>`,
  styleUrls: ['../../social-hub.scss'],
  styles: [`.composer{grid-template-columns:minmax(0,1.35fr) minmax(340px,.65fr)}.platform-options{display:flex;gap:9px;flex-wrap:wrap}.platform-options button{border:1px solid #dce2ec;background:#fff;padding:12px 16px;border-radius:11px;font-weight:750;cursor:pointer}.platform-options button.selected{border-color:#526be0;background:#eef2ff;color:#3454c1}.tag{border:0;border-radius:99px;padding:6px 10px;color:#3f5ab8;background:#eef2ff;cursor:pointer}.selected-media{display:flex;align-items:center;gap:12px;padding:11px;background:#f5f7fb;border-radius:11px}.selected-media img{width:55px;height:45px;object-fit:cover;border-radius:8px}.selected-media div{display:grid;flex:1}.selected-media small{color:#78849a}.selected-media button{border:0;background:none;color:#c23d49}.composer-actions{display:flex;justify-content:flex-end;gap:10px;padding:16px 22px;border-top:1px solid #e8ecf2}@media(max-width:950px){.composer{grid-template-columns:1fr}.preview-wrap{position:static}}`],
})
export class CreatePostComponent implements OnDestroy {
  private fb = inject(FormBuilder); private service = inject(SocialHubMockService); private alerts = inject(AlertService); private router = inject(Router); private route = inject(ActivatedRoute);
  platforms: SocialPlatform[] = ['linkedin']; hashtags = ['JervixOne']; media?: SocialMedia; submitted = false; savedState = 'Draft autosaved just now';
  form = this.fb.nonNullable.group({ title: [''], caption: ['', Validators.maxLength(2200)], hashtagInput: [''], link: ['', Validators.pattern('^$|https?://.+')], publishing: ['later'], approval: ['approval'], date: [this.route.snapshot.queryParamMap.get('date') || '2026-08-01'], time: ['10:30'], timezone: ['Asia/Kolkata'], campaign: [''] });
  togglePlatform(p: SocialPlatform) { this.platforms = this.platforms.includes(p) ? this.platforms.filter(x => x !== p) : [...this.platforms, p]; }
  selectAll() { this.platforms = ['linkedin', 'instagram']; }
  append(text: string) { this.form.controls.caption.setValue(this.form.controls.caption.value + text); }
  addHashtag(e: Event) { e.preventDefault(); const value = this.form.controls.hashtagInput.value.trim().replace('#',''); if (value && !this.hashtags.some(t => t.toLowerCase() === value.toLowerCase())) this.hashtags = [...this.hashtags, value]; this.form.controls.hashtagInput.setValue(''); }
  removeTag(tag: string) { this.hashtags = this.hashtags.filter(t => t !== tag); }
  upload(files: File[]) { const file = files[0]; if (!file) return; this.service.uploadMedia(file).subscribe(media => this.media = media); }
  submit(status: SocialPostStatus) {
    this.submitted = true;
    if (this.form.invalid || !this.platforms.length || (!this.form.value.caption?.trim() && !this.media)) { this.alerts.warning('Complete your post', 'Choose a platform and add a caption or media.'); return; }
    if (status === 'scheduled' && (!this.form.value.date || !this.form.value.time || new Date(`${this.form.value.date}T${this.form.value.time}`) <= new Date())) { this.alerts.warning('Choose a future time', 'Scheduled posts must be set for a future date and time.'); return; }
    const scheduledAt = status === 'scheduled' ? `${this.form.value.date}T${this.form.value.time}:00` : undefined;
    this.service.createPost({ ...this.form.getRawValue(), platforms: this.platforms, hashtags: this.hashtags, media: this.media ? [this.media] : [], scheduledAt }, status).subscribe(() => { this.alerts.success(status === 'draft' ? 'Draft saved' : 'Post ready', `The post was ${status.replace('_',' ')} successfully.`); this.router.navigate(['/app/social-hub/posts']); });
  }
  ngOnDestroy() { if (this.media?.url.startsWith('blob:')) URL.revokeObjectURL(this.media.url); }
}
