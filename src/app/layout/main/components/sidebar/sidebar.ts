
import { Component, EventEmitter, inject, Output } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PermissionService } from '../../../../core/services/permission.service';

@Component({
  selector: 'app-sidebar',
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})

export class Sidebar {
  @Output() itemSelected = new EventEmitter<void>();
  permissionService = inject(PermissionService);
  router = inject(Router);

  permissions = {
    // Dashboard
    dashboard: 'dashboard.view',

    // Users & Roles
    users: 'users.view',
    roles: 'roles.view',

    // Audit
    auditLogs: 'audit.view',
    activityLogs: 'activitylogs.view',

    // Settings
    settings: 'settings.view',

    // Organization
    profile: '',
    employeeRecords: 'employee.view',
    orgHierarchy: 'orgHierarchy.view',
    departments: 'departments.view',
    teams: 'teams.view',
    designations: 'designations.view',   // ✅ ADDED
    invitations: 'invitations.view',     // ✅ ADDED

    // Operations
    taskManagement: 'taskManagement.view',
    taskAssignments: 'taskAssignments.view',
    projects: 'projects.view',
    timesheetReports: 'timesheetReports.view',
    attendance: 'attendance.view',

    // Admin
    systemSettings: 'systemSettings.view',
  };

  menuSections = [
   

  {
    header: 'ORGANIZATION',
    icon: 'organization',
    items: [
      {
        permission: this.permissions.profile,
        label: 'Profile',
        icon: 'profile',
        route: '/app/organizations/user-profile',
      },
      {
        permission: this.permissions.employeeRecords,
        label: 'Dashboard',
        icon: 'dashboard',
        route: '/app/home',
      },
      {
        permission: this.permissions.employeeRecords,
        label: 'Employees',
        icon: 'employee-records',
        route: '/app/organizations/employees',
      },
      // {
      //   permission: this.permissions.orgHierarchy,
      //   label: 'Hierarchy',
      //   icon: 'org-hierarchy',
      //   route: '/app/organizations/reporting',
      // },
      {
        permission: this.permissions.departments,
        label: 'Departments',
        icon: 'departments',
        route: '/app/organizations/departments',
      },
      {
        permission: this.permissions.teams,
        label: 'Teams',
        icon: 'teams',
        route: '/app/organizations/teams',
      },
      {
        permission: this.permissions.designations,
        label: 'Designations',
        icon: 'designations',
        route: '/app/organizations/designations',
      },
      // {
      //   permission: this.permissions.invitations,
      //   label: 'Invitations',
      //   icon: 'invitations',
      //   route: '/app/organizations/invitations',
      // }
    ],
  },

  {
    header: 'MANAGEMENT',
    icon: 'management',
    items: [
      {
        permission: this.permissions.users,
        label: 'Users',
        icon: 'users',
        route: '/app/users',   // ✅ FIXED
      },
      {
        permission: this.permissions.roles,
        label: 'Roles',
        icon: 'roles',
        route: '/app/roles',   // ✅ FIXED
      },
    ],
  },

  {
    header: 'OPERATIONS',
    icon: 'task-management',
    items: [
      // {
      //   permission: this.permissions.taskManagement,
      //   label: 'Task Management',
      //   icon: 'task-management',
      //   route: '/app/operations/task-management',
      // },
      {
        permission: this.permissions.taskAssignments,
        label: 'Task Assignments',
        icon: 'task-assignments',
        route: '/app/operations/task-assignments',
      },
      {
        permission: this.permissions.projects,
        label: 'Projects',
        icon: 'projects',
        route: '/app/operations/projects',
      },
      {
        permission: this.permissions.attendance,
        label: 'Attendance',
        icon: 'attendance',
        route: '/app/attendance',
      },
      {
        permission: this.permissions.timesheetReports,
        label: 'Report',
        icon: 'report',
        route: '/app/operations/reports',
      },
    ],
  },

  // {
  //   header: 'COMPLIANCE',
  //   icon: 'audit-logs',
  //   items: [
  //     {
  //       permission: this.permissions.auditLogs,
  //       label: 'Audit Logs',
  //       icon: 'audit-logs',
  //       route: '/app/compliance/audit-logs',
  //     },
  //     {
  //       permission: this.permissions.activityLogs,
  //       label: 'Activity Logs',
  //       icon: 'activity-logs',
  //       route: '/app/compliance/activity-logs',
  //     },
  //   ],
  // },

  {
    header: 'ADMINISTRATION',
    icon: 'settings',
    items: [
      {
        permission: this.permissions.settings,
        label: 'Settings',
        icon: 'settings',
        route: '/app/settings',
      },
    ],
  },
];

  hasVisibleItems(section: (typeof this.menuSections)[number]): boolean {
    return section.items.some(
      (item) => !item.permission || this.hasPermission(item.permission),
    );
  }

  hasPermission(permission: string): boolean {
    if (permission === this.permissions.attendance) {
      return this.permissionService.has('attendance.view') || this.permissionService.has('attendance.view_own');
    }
    return this.permissionService.has(permission);
  }

  navigateTo(route: string, event?: Event): void {
    event?.preventDefault();
    this.router.navigateByUrl(route).then(() => this.itemSelected.emit());
  }
}
