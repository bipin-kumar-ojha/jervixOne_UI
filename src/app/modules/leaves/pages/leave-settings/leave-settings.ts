import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { PermissionService } from '../../../../core/services/permission.service';
import { LeaveSettings } from '../../models/leave.model';
import { LeaveService } from '../../services/leave.service';

@Component({ selector:'app-leave-settings-page', standalone:true, imports:[CommonModule,FormsModule], templateUrl:'./leave-settings.html', styleUrl:'../../leave.scss' })
export class LeaveSettingsPage implements OnInit {
  private service=inject(LeaveService); private permissions=inject(PermissionService);
  model:LeaveSettings|null=null; error=''; message=''; needsSetup=false;
  readonly loading=signal(true); readonly saving=signal(false);
  readonly months=['January','February','March','April','May','June','July','August','September','October','November','December'];
  ngOnInit():void { this.load(); }
  can(key:string):boolean { return this.permissions.has(key) || (key === 'leave.settings.update' && this.permissions.has('leave.setup')); }
  setAttachmentTypes(value:string):void { if(this.model)this.model.attachmentAllowedTypes=value.split(',').map(item=>item.trim()).filter(Boolean); }
  load():void {
    this.loading.set(true); this.error='';
    this.service.getSettings().pipe(finalize(()=>this.loading.set(false))).subscribe({
      next:value=>{ this.model=value; this.needsSetup=false; },
      error:error=>{ this.needsSetup=error?.status===404; this.error=error?.error?.message||'Leave Management settings could not be loaded.'; }
    });
  }
  setup():void { this.service.setup().subscribe({next:result=>{this.message=result.message;this.needsSetup=false;this.load();},error:error=>this.error=error?.error?.message||'Unable to initialize Leave Management.'}); }
  save():void { if(!this.model)return;this.saving.set(true);this.service.updateSettings(this.model).pipe(finalize(()=>this.saving.set(false))).subscribe({next:result=>this.message=result.message,error:error=>this.error=error?.error?.message||'Unable to save settings.'}); }
}
