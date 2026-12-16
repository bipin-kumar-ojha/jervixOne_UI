import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { PermissionService } from '../../../../core/services/permission.service';
import { AlertService } from '../../../../core/services/alert.service';
import { LeaveRequest } from '../../models/leave.model';
import { LeaveService } from '../../services/leave.service';

@Component({selector:'app-leave-approvals',standalone:true,imports:[CommonModule],templateUrl:'./leave-approvals.html',styleUrl:'../../leave.scss'})
export class LeaveApprovals implements OnInit {
  private s=inject(LeaveService); private p=inject(PermissionService); private alerts=inject(AlertService);
  readonly items=signal<LeaveRequest[]>([]); readonly loading=signal(true); error='';
  ngOnInit(){this.load()}
  load(){this.loading.set(true);this.error='';this.s.getPendingApprovals({page:1,limit:50}).pipe(finalize(()=>this.loading.set(false))).subscribe({next:r=>this.items.set(r.requests),error:e=>{this.items.set([]);this.error=e?.error?.message||'Unable to load approvals.'}})}
  can(k:string){return this.p.has(k)}
  async approve(r:LeaveRequest){const comment=await this.alerts.prompt('Approve leave request','Approval comment (optional)','','textarea',false);if(comment===null)return;this.s.approve(r.id,comment).subscribe({next:result=>{void this.alerts.success('Leave approved',result.message);this.load()},error:e=>void this.alerts.error('Approval failed',this.alerts.messageFrom(e,'Unable to approve request.'))})}
  async reject(r:LeaveRequest){const reason=await this.alerts.prompt('Reject leave request','Rejection reason','','textarea',true);if(!reason)return;this.s.reject(r.id,reason).subscribe({next:result=>{void this.alerts.success('Leave rejected',result.message);this.load()},error:e=>void this.alerts.error('Rejection failed',this.alerts.messageFrom(e,'Unable to reject request.'))})}
}
