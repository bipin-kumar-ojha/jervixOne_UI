import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { defaultIfEmpty, finalize, forkJoin, of } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { PermissionService } from '../../../../core/services/permission.service';
import { LeaveBalance, LeaveDashboardSummary, LeaveRequest } from '../../models/leave.model';
import { LeaveService } from '../../services/leave.service';
@Component({selector:'app-leave-dashboard',standalone:true,imports:[CommonModule,RouterModule],templateUrl:'./leave-dashboard.html',styleUrl:'../../leave.scss'})
export class LeaveDashboard implements OnInit {
  private service=inject(LeaveService);
  private auth=inject(AuthService);
  private permissions=inject(PermissionService);
  readonly isSuperAdmin=this.roleName().replace(/[\s_-]/g,'').toLowerCase()==='superadmin';
  readonly canApply=this.permissions.has('leave.apply')&&!this.isSuperAdmin;
  readonly loading=signal(true); error=''; summary:LeaveDashboardSummary|null=null; balances:LeaveBalance[]=[]; requests:LeaveRequest[]=[];
  ngOnInit(){
    const emptySummary: LeaveDashboardSummary={pendingRequests:0,approvedThisYear:0,upcomingLeave:0,pendingApprovals:0,employeesOnLeaveToday:0,upcomingTeamLeaves:0,approvedDaysThisMonth:0,rejectedRequests:0,unpaidLeaveDays:0,balances:[],recentRequests:[]};
    forkJoin({
      summary:this.service.getDashboardSummary().pipe(defaultIfEmpty(emptySummary)),
      balances:(this.isSuperAdmin?of([]):this.service.getMyBalances(new Date().getFullYear())).pipe(defaultIfEmpty([])),
      requests:(this.isSuperAdmin?this.service.getAllRequests({limit:5,page:1}):this.service.getMyRequests({limit:5,page:1})).pipe(defaultIfEmpty({requests:[],pagination:{page:1,limit:5,total:0,pages:1}}))
    }).pipe(finalize(()=>this.loading.set(false))).subscribe({
      next:r=>{this.summary=r.summary;this.balances=r.balances;this.requests=r.requests.requests},
      error:e=>this.error=e?.error?.message||'Unable to load leave overview.'
    });
  }
  typeName(b:LeaveBalance){return typeof b.leaveType==='string'?b.leaveType:b.leaveType.name}
  typeColor(b:LeaveBalance){return typeof b.leaveType==='string'?'#0f8a78':b.leaveType.color||'#0f8a78'}
  typeInitials(b:LeaveBalance){return this.typeName(b).split(/\s+/).filter(Boolean).slice(0,2).map(word=>word[0]).join('').toUpperCase()||'L'}
  balanceTotal(b:LeaveBalance){return Math.max(0,b.available+b.used+b.pending)}
  availablePercent(b:LeaveBalance){const total=this.balanceTotal(b);return total?Math.max(0,Math.min(100,Math.round((b.available/total)*100))):0}
  private roleName():string{const role=this.auth.getUser()?.role;return(typeof role==='string'?role:role?.name||'').trim()}
}
