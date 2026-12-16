import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { finalize } from 'rxjs';
import { PermissionService } from '../../../../core/services/permission.service';
import { LeaveBalance } from '../../models/leave.model';
import { LeaveService } from '../../services/leave.service';

@Component({selector:'app-leave-balances',standalone:true,imports:[CommonModule,FormsModule,RouterModule],templateUrl:'./leave-balances.html',styleUrl:'../../leave.scss'})
export class LeaveBalances implements OnInit {
  private s=inject(LeaveService); private route=inject(ActivatedRoute); private p=inject(PermissionService);
  scope='mine'; year=new Date().getFullYear(); readonly balances=signal<LeaveBalance[]>([]); readonly loading=signal(true); error=''; selected:LeaveBalance|null=null; days=1; adjustmentType:'add'|'subtract'='add'; reason='';
  ngOnInit(){this.scope=this.route.snapshot.data['scope'];this.load()}
  load(){this.loading.set(true);this.error='';const call=this.scope==='admin'?this.s.getBalances({year:this.year}):this.s.getMyBalances(this.year);call.pipe(finalize(()=>this.loading.set(false))).subscribe({next:v=>this.balances.set(v),error:e=>{this.balances.set([]);this.error=e?.error?.message||'Unable to load balances.'}})}
  name(b:LeaveBalance){return typeof b.leaveType==='string'?b.leaveType:b.leaveType.name}
  code(b:LeaveBalance){return typeof b.leaveType==='string'?'':b.leaveType.code}
  color(b:LeaveBalance){return typeof b.leaveType==='string'?'#087f72':b.leaveType.color}
  usage(b:LeaveBalance){const total=b.available+b.used+b.pending;return total>0?Math.min(100,(b.used/total)*100):0}
  canAdjust(){return this.p.has('leave.balance.adjust')||this.p.has('leave.setup')}
  adjust(){if(!this.selected||!this.reason.trim()||this.days<=0){this.error='Enter a positive number of days and an audit reason.';return}this.s.adjustBalance(this.selected.id,{days:this.days,adjustmentType:this.adjustmentType,reason:this.reason.trim()}).subscribe({next:()=>{this.selected=null;this.reason='';this.days=1;this.load()},error:e=>this.error=e?.error?.message||'Unable to adjust balance.'})}
}
