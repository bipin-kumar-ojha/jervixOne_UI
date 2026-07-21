import { Component, inject } from '@angular/core';
import { CommonModule, LowerCasePipe } from '@angular/common';
import { PermissionService } from '../../../../core/services/permission.service';

@Component({
  selector: 'app-task-management',
  imports: [LowerCasePipe, CommonModule],
  templateUrl: './task-management.html',
  styleUrl: './task-management.scss',
})
export class TaskManagement {
  private permissionService = inject(PermissionService);
  readonly createPermission = 'taskManagement.create';

  canCreateTask(): boolean {
    return this.permissionService.has(this.createPermission);
  }

  columns = [
    {
      title: 'Todo',
      tasks: [
        {
          title: 'Update Employee Onboarding',
          description: 'Revise onboarding documentation and process flow',
          priority: 'MEDIUM',
          assignee: 'Michael Chen',
          dueDate: '18/03/2026',
        },
        {
          title: 'Design System Update',
          description: 'Update component library with new design tokens',
          priority: 'MEDIUM',
          assignee: 'Emily Rodriguez',
          dueDate: '22/03/2026',
        },
      ],
    },
    {
      title: 'In Progress',
      tasks: [
        {
          title: 'Security Audit Review',
          description: 'Conduct comprehensive security audit of authentication system',
          priority: 'CRITICAL',
          assignee: 'Sarah Johnson',
          dueDate: '15/03/2026',
        },
        {
          title: 'Database Optimization',
          description: 'Optimize database queries and indexing for better performance',
          priority: 'HIGH',
          assignee: 'David Kim',
          dueDate: '20/03/2026',
        },
      ],
    },
    {
      title: 'Review',
      tasks: [
        {
          title: 'Quarterly Report',
          description: 'Prepare Q1 2026 compliance and audit report',
          priority: 'HIGH',
          assignee: 'Lisa Anderson',
          dueDate: '16/03/2026',
        },
      ],
    },
    {
      title: 'Completed',
      tasks: [
        {
          title: 'API Integration Testing',
          description: 'Test third-party API integrations and error handling',
          priority: 'LOW',
          assignee: 'James Wilson',
          dueDate: '12/03/2026',
        },
      ],
    },
  ];
}
