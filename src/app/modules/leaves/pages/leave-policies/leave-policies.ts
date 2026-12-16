import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PermissionService } from '../../../../core/services/permission.service';
import { LeavePolicy, LeavePolicyRule, LeaveType } from '../../models/leave.model';
import { LeaveService } from '../../services/leave.service';

@Component({selector:'app-leave-policies-page',standalone:true,imports:[CommonModule,FormsModule],templateUrl:'./leave-policies.html',styleUrl:'../../leave.scss'})
export class LeavePoliciesPage implements OnInit {
  private s=inject(LeaveService); private p=inject(PermissionService);
  items:LeavePolicy[]=[]; leaveTypes:LeaveType[]=[]; editing:Partial<LeavePolicy>|null=null; error=''; saving=false;
  ngOnInit(){this.load();this.s.getLeaveTypes(true).subscribe({next:value=>this.leaveTypes=value,error:e=>this.error=e?.error?.message||'Unable to load leave types.'})}
  load(){this.error='';this.s.getPolicies().subscribe({next:v=>this.items=v,error:e=>this.error=e?.error?.message||'Unable to load policies.'})}
  can(k:string){return this.p.has(k)||this.p.has('leave.setup')}
  create(){this.error='';this.editing={name:'',description:'',effectiveFrom:new Date().toISOString().slice(0,10),effectiveTo:null,isActive:true,isDefault:false,applicableEmploymentTypes:['full-time'],rules:[]}}
  edit(policy:LeavePolicy){this.error='';this.editing={...policy,applicableEmploymentTypes:[...policy.applicableEmploymentTypes],rules:policy.rules.map(rule=>({...rule,leaveTypeId:typeof rule.leaveTypeId==='string'?rule.leaveTypeId:rule.leaveTypeId.id}))}}
  toggleEmploymentType(type:'full-time'|'contract'|'intern',checked:boolean){if(!this.editing)return;const values=this.editing.applicableEmploymentTypes||[];this.editing.applicableEmploymentTypes=checked?[...new Set([...values,type])]:values.filter(value=>value!==type)}
  addRule(){if(!this.editing)return;const used=new Set((this.editing.rules||[]).map(rule=>typeof rule.leaveTypeId==='string'?rule.leaveTypeId:rule.leaveTypeId.id));const type=this.leaveTypes.find(item=>!used.has(item.id));if(!type){this.error='Every active leave type already has a rule in this policy.';return}const rule:LeavePolicyRule={leaveTypeId:type.id,annualEntitlement:12,openingBalance:0,monthlyAccrual:0,carryForwardAllowed:false,maximumCarryForward:0,negativeBalanceAllowed:false,excludeWeekends:true,excludeHolidays:true,noticePeriodDays:0,maximumConsecutiveDays:30,requiresAttachmentAfterDays:null};this.editing.rules=[...(this.editing.rules||[]),rule];this.error=''}
  removeRule(index:number){if(this.editing)this.editing.rules=(this.editing.rules||[]).filter((_,i)=>i!==index)}
  save(){if(!this.editing?.name?.trim()){this.error='Policy name is required.';return}if(!this.editing.applicableEmploymentTypes?.length){this.error='Select at least one employment type.';return}if(this.editing.effectiveTo&&this.editing.effectiveFrom&&this.editing.effectiveTo<this.editing.effectiveFrom){this.error='Effective-to date cannot be before effective-from date.';return}const rules=this.editing.rules||[];if(!rules.length){this.error='Add at least one leave entitlement rule.';return}if(new Set(rules.map(rule=>typeof rule.leaveTypeId==='string'?rule.leaveTypeId:rule.leaveTypeId.id)).size!==rules.length){this.error='Each leave type can appear only once in a policy.';return}this.saving=true;const payload={...this.editing,name:this.editing.name.trim()};const call=this.editing.id?this.s.updatePolicy(this.editing.id,payload):this.s.createPolicy(payload);call.subscribe({next:()=>{this.saving=false;this.editing=null;this.load()},error:e=>{this.saving=false;this.error=e?.error?.message||'Unable to save policy.'}})}
  makeDefault(id:string){this.s.setDefaultPolicy(id).subscribe({next:()=>this.load(),error:e=>this.error=e?.error?.message||'Unable to update default policy.'})}
}
