import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PermissionService } from '../../../../core/services/permission.service';
import { AuthService } from '../../../../core/services/auth.service';
@Component({ selector: 'app-leave-shell', standalone: true, imports: [CommonModule, RouterModule], templateUrl: './leave-shell.html', styleUrl: '../../leave.scss' })
export class LeaveShell {
  permissions = inject(PermissionService);
  private auth = inject(AuthService);
  readonly isSuperAdmin = this.roleName().replace(/[\s_-]/g, '').toLowerCase() === 'superadmin';
  can(key: string): boolean { return this.permissions.has(key); }
  private roleName(): string { const role=this.auth.getUser()?.role; return (typeof role==='string' ? role : role?.name || '').trim(); }
}
