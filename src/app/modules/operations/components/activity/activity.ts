import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

type ActivityStatus = 'Success' | 'Warning' | 'Failed';
type ActivityTone = 'created' | 'updated' | 'completed' | 'login' | 'warning';

interface PortalActivity {
  id: number;
  actor: string;
  initials: string;
  action: string;
  tone: ActivityTone;
  module: string;
  description: string;
  occurredAt: string;
  status: ActivityStatus;
}

@Component({
  selector: 'app-activity',
  imports: [CommonModule, FormsModule],
  templateUrl: './activity.html',
  styleUrl: './activity.scss',
})
export class Activity {
  searchTerm = '';
  selectedModule = 'All modules';
  selectedStatus = 'All statuses';

  readonly activities: PortalActivity[] = [
    { id: 1, actor: 'Sarah Johnson', initials: 'SJ', action: 'Created', tone: 'created', module: 'Employees', description: 'Created an employee record for John Smith', occurredAt: '04 Aug 2026, 02:32 PM', status: 'Success' },
    { id: 2, actor: 'Michael Chen', initials: 'MC', action: 'Updated', tone: 'updated', module: 'Projects', description: 'Updated the delivery date for Website Redesign', occurredAt: '04 Aug 2026, 02:15 PM', status: 'Success' },
    { id: 3, actor: 'Emily Rodriguez', initials: 'ER', action: 'Approved', tone: 'completed', module: 'Leave', description: 'Approved Priya Sharma’s annual leave request', occurredAt: '04 Aug 2026, 01:58 PM', status: 'Success' },
    { id: 4, actor: 'David Kim', initials: 'DK', action: 'Signed in', tone: 'login', module: 'Authentication', description: 'Signed in to the employee portal', occurredAt: '04 Aug 2026, 01:45 PM', status: 'Success' },
    { id: 5, actor: 'Lisa Anderson', initials: 'LA', action: 'Login failed', tone: 'warning', module: 'Authentication', description: 'A sign-in attempt failed because of an incorrect password', occurredAt: '04 Aug 2026, 01:30 PM', status: 'Failed' },
    { id: 6, actor: 'James Wilson', initials: 'JW', action: 'Updated', tone: 'updated', module: 'Roles', description: 'Changed permissions assigned to the Manager role', occurredAt: '04 Aug 2026, 01:12 PM', status: 'Warning' },
    { id: 7, actor: 'Sarah Johnson', initials: 'SJ', action: 'Assigned', tone: 'created', module: 'Tasks', description: 'Assigned “Prepare release notes” to the Product team', occurredAt: '04 Aug 2026, 12:48 PM', status: 'Success' },
    { id: 8, actor: 'Michael Chen', initials: 'MC', action: 'Checked in', tone: 'completed', module: 'Attendance', description: 'Recorded a portal attendance check-in', occurredAt: '04 Aug 2026, 09:25 AM', status: 'Success' },
  ];

  get modules(): string[] {
    return ['All modules', ...new Set(this.activities.map((activity) => activity.module))];
  }

  get filteredActivities(): PortalActivity[] {
    const query = this.searchTerm.trim().toLowerCase();
    return this.activities.filter((activity) => {
      const matchesSearch = !query || [activity.actor, activity.action, activity.module, activity.description]
        .some((value) => value.toLowerCase().includes(query));
      const matchesModule = this.selectedModule === 'All modules' || activity.module === this.selectedModule;
      const matchesStatus = this.selectedStatus === 'All statuses' || activity.status === this.selectedStatus;
      return matchesSearch && matchesModule && matchesStatus;
    });
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedModule = 'All modules';
    this.selectedStatus = 'All statuses';
  }
}
