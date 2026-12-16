import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'j-icon',
  standalone: true,
  imports: [CommonModule],
  template: `
    <svg
      [attr.width]="size"
      [attr.height]="size"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="j-icon-svg"
      [ngSwitch]="normalizedName"
    >
      <!-- Navigation & Controls -->
      <path *ngSwitchCase="'chevron-down'" d="m6 9 6 6 6-6"/>
      <path *ngSwitchCase="'chevron-right'" d="m9 18 6-6-6-6"/>
      <path *ngSwitchCase="'chevron-up'" d="m18 15-6-6-6 6"/>
      <path *ngSwitchCase="'chevron-left'" d="m15 18-6-6 6-6"/>
      <path *ngSwitchCase="'layers'" d="m12 2 10 5-10 5L2 7l10-5Zm0 10 10 5-10 5-10-5 10-5Zm0 5 10 5-10 5-10-5 10-5Z"/>
      <ng-container *ngSwitchCase="'more-horizontal'">
        <circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>
      </ng-container>
      <ng-container *ngSwitchCase="'dots'">
        <circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>
      </ng-container>

      <!-- Profile -->
      <ng-container *ngSwitchCase="'profile'">
        <circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>
      </ng-container>

      <!-- Dashboard -->
      <ng-container *ngSwitchCase="'layout-dashboard'">
        <rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>
      </ng-container>
      <ng-container *ngSwitchCase="'dashboard'">
        <path d="M3 13h8V3H3z"/><path d="M13 21h8V11h-8z"/><path d="M13 3h8v6h-8z"/><path d="M3 21h8v-6H3z"/>
      </ng-container>

      <!-- People, Employees & Teams -->
      <ng-container *ngSwitchCase="'employee-records'">
        <path d="M16 21v-2a4 4 0 0 0-8 0v2"/><circle cx="12" cy="7" r="4"/><path d="M20 8v6M23 11h-6"/>
      </ng-container>
      <ng-container *ngSwitchCase="'employees'">
        <path d="M16 21v-2a4 4 0 0 0-8 0v2"/><circle cx="12" cy="7" r="4"/><path d="M20 8v6M23 11h-6"/>
      </ng-container>
      <ng-container *ngSwitchCase="'teams'">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </ng-container>
      <ng-container *ngSwitchCase="'users'">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </ng-container>
      <ng-container *ngSwitchCase="'user'">
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
      </ng-container>
      <ng-container *ngSwitchCase="'user-plus'">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>
      </ng-container>

      <!-- Designations & Roles -->
      <ng-container *ngSwitchCase="'designations'">
        <path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>
      </ng-container>
      <ng-container *ngSwitchCase="'roles'">
        <path d="M12 2l7 4v6c0 5-3.4 8.7-7 10-3.6-1.3-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>
      </ng-container>

      <!-- Company Profile, Departments & Buildings -->
      <ng-container *ngSwitchCase="'company-profile'">
        <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>
      </ng-container>
      <ng-container *ngSwitchCase="'departments'">
        <path d="M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16"/><path d="M9 21v-6h6v6"/><path d="M8 7h1M15 7h1M8 11h1M15 11h1"/>
      </ng-container>
      <ng-container *ngSwitchCase="'building-2'">
        <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>
      </ng-container>
      <ng-container *ngSwitchCase="'building'">
        <rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M8 10h.01"/><path d="M16 10h.01"/><path d="M8 14h.01"/><path d="M16 14h.01"/>
      </ng-container>
      <ng-container *ngSwitchCase="'briefcase'">
        <rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
      </ng-container>

      <!-- Salary Template, Structure & Salary Components -->
      <ng-container *ngSwitchCase="'salary-template'">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8M8 17h5M8 9h2"/><circle cx="16" cy="17" r="1.5"/>
      </ng-container>
      <ng-container *ngSwitchCase="'salary-templates'">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8M8 17h5M8 9h2"/><circle cx="16" cy="17" r="1.5"/>
      </ng-container>
      <ng-container *ngSwitchCase="'salary-component'">
        <rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18M3 15h18M9 9v12M15 9v12"/>
      </ng-container>
      <ng-container *ngSwitchCase="'salary-components'">
        <rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18M3 15h18M9 9v12M15 9v12"/>
      </ng-container>
      <ng-container *ngSwitchCase="'salary-structure'">
        <rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18M3 15h18M9 9v12M15 9v12"/>
      </ng-container>
      <ng-container *ngSwitchCase="'template'">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8M8 17h5M8 9h2"/>
      </ng-container>
      <ng-container *ngSwitchCase="'templates'">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8M8 17h5M8 9h2"/>
      </ng-container>
      <ng-container *ngSwitchCase="'calculator'">
        <rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01M12 10h.01M8 10h.01M12 14h.01M8 14h.01M12 18h.01M8 18h.01"/>
      </ng-container>
      <ng-container *ngSwitchCase="'coins'">
        <circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18M7 6h1v4M17 12h1v4"/>
      </ng-container>

      <!-- Invoices, Billing, Subscription & Finance -->
      <ng-container *ngSwitchCase="'invoices'">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><line x1="10" x2="8" y1="9" y2="9"/>
      </ng-container>
      <ng-container *ngSwitchCase="'invoice'">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><line x1="10" x2="8" y1="9" y2="9"/>
      </ng-container>
      <ng-container *ngSwitchCase="'billing'">
        <rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/><path d="M7 15h.01"/><path d="M11 15h2"/>
      </ng-container>
      <ng-container *ngSwitchCase="'subscription'">
        <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>
      </ng-container>
      <ng-container *ngSwitchCase="'subscriptions'">
        <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>
      </ng-container>
      <ng-container *ngSwitchCase="'receipt'">
        <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 6v12"/>
      </ng-container>
      <ng-container *ngSwitchCase="'credit-card'">
        <rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>
      </ng-container>
      <ng-container *ngSwitchCase="'card'">
        <rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>
      </ng-container>
      <ng-container *ngSwitchCase="'wallet'">
        <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>
      </ng-container>
      <ng-container *ngSwitchCase="'payslip'">
        <path d="M6 2h9l4 4v16H6z"/><path d="M14 2v5h5M9 12h6M9 16h6M9 8h1"/>
      </ng-container>
      <ng-container *ngSwitchCase="'payroll'">
        <rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>
      </ng-container>
      <ng-container *ngSwitchCase="'file-text'">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><polyline points="10 9 9 9 8 9"/>
      </ng-container>

      <!-- Support & Tickets -->
      <ng-container *ngSwitchCase="'support-tickets'">
        <path d="M4 4h16v16H4Z"/><path d="M8 9h8M8 13h5M17 17h.01"/>
      </ng-container>
      <ng-container *ngSwitchCase="'support-ticket'">
        <path d="M4 4h16v16H4Z"/><path d="M8 9h8M8 13h5M17 17h.01"/>
      </ng-container>
      <ng-container *ngSwitchCase="'ticket'">
        <path d="M4 4h16v16H4Z"/><path d="M8 9h8M8 13h5M17 17h.01"/>
      </ng-container>
      <ng-container *ngSwitchCase="'support'">
        <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><line x1="4.93" x2="9.17" y1="4.93" y2="9.17"/><line x1="14.83" x2="19.07" y1="14.83" y2="19.07"/><line x1="14.83" x2="19.07" y1="9.17" y2="4.93"/><line x1="4.93" x2="9.17" y1="19.07" y2="14.83"/>
      </ng-container>
      <ng-container *ngSwitchCase="'life-buoy'">
        <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><line x1="4.93" x2="9.17" y1="4.93" y2="9.17"/><line x1="14.83" x2="19.07" y1="14.83" y2="19.07"/><line x1="14.83" x2="19.07" y1="9.17" y2="4.93"/><line x1="4.93" x2="9.17" y1="19.07" y2="14.83"/>
      </ng-container>

      <!-- Tasks, Projects & Operations -->
      <ng-container *ngSwitchCase="'task-assignments'">
        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12l2 2 4-4"/><path d="M9 17h6"/>
      </ng-container>
      <ng-container *ngSwitchCase="'tasks'">
        <polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
      </ng-container>
      <ng-container *ngSwitchCase="'check-square'">
        <polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
      </ng-container>
      <ng-container *ngSwitchCase="'task'">
        <polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
      </ng-container>
      <ng-container *ngSwitchCase="'projects'">
        <path d="M3 7h18"/><path d="M5 7l2-4h10l2 4"/><path d="M5 7v12a2 2 0 002 2h10a2 2 0 002-2V7"/><path d="M9 13h6"/>
      </ng-container>
      <ng-container *ngSwitchCase="'folder-kanban'">
        <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/><path d="M8 10v4"/><path d="M12 10v2"/><path d="M16 10v6"/>
      </ng-container>
      <ng-container *ngSwitchCase="'folder'">
        <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/>
      </ng-container>

      <!-- Holiday Calendar, Attendance & Leaves -->
      <ng-container *ngSwitchCase="'holiday-calendar'">
        <rect width="18" height="18" x="3" y="4" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/>
      </ng-container>
      <ng-container *ngSwitchCase="'holidays'">
        <rect width="18" height="18" x="3" y="4" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/>
      </ng-container>
      <ng-container *ngSwitchCase="'attendance'">
        <rect width="18" height="18" x="3" y="4" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/>
      </ng-container>
      <ng-container *ngSwitchCase="'calendar-check'">
        <rect width="18" height="18" x="3" y="4" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/>
      </ng-container>
      <ng-container *ngSwitchCase="'leave-management'">
        <rect width="18" height="18" x="3" y="4" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 10h18"/>
      </ng-container>
      <ng-container *ngSwitchCase="'leaves'">
        <rect width="18" height="18" x="3" y="4" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 10h18"/>
      </ng-container>
      <ng-container *ngSwitchCase="'leave'">
        <rect width="18" height="18" x="3" y="4" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 10h18"/>
      </ng-container>
      <ng-container *ngSwitchCase="'calendar'">
        <rect width="18" height="18" x="3" y="4" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 10h18"/>
      </ng-container>
      <ng-container *ngSwitchCase="'calendar-days'">
        <rect width="18" height="18" x="3" y="4" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/>
      </ng-container>

      <!-- Reports & Analytics -->
      <ng-container *ngSwitchCase="'report'">
        <path d="M4 19V9"/><path d="M10 19V5"/><path d="M16 19v-7"/><path d="M22 19H2"/><path d="M16 8l3-3 3 3"/>
      </ng-container>
      <ng-container *ngSwitchCase="'reports'">
        <line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/>
      </ng-container>
      <ng-container *ngSwitchCase="'bar-chart'">
        <line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/>
      </ng-container>

      <!-- Clock & Timesheets -->
      <ng-container *ngSwitchCase="'clock'">
        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
      </ng-container>
      <ng-container *ngSwitchCase="'timesheets'">
        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
      </ng-container>

      <!-- Knowledge Base, Handbook & Announcements -->
      <ng-container *ngSwitchCase="'knowledge-base'">
        <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>
      </ng-container>
      <ng-container *ngSwitchCase="'help-circle'">
        <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>
      </ng-container>
      <ng-container *ngSwitchCase="'book-open'">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
      </ng-container>
      <ng-container *ngSwitchCase="'hr-handbook'">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5Z"/><path d="M4 5.5v14M8 7h8M8 11h6"/>
      </ng-container>
      <ng-container *ngSwitchCase="'announcement'">
        <path d="m3 11 15-6v14L3 13Z"/><path d="M7 14v5h4v-4M20 9v6"/>
      </ng-container>
      <ng-container *ngSwitchCase="'announcements'">
        <path d="m3 11 15-6v14L3 13Z"/><path d="M7 14v5h4v-4M20 9v6"/>
      </ng-container>
      <ng-container *ngSwitchCase="'megaphone'">
        <path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>
      </ng-container>
      <ng-container *ngSwitchCase="'downloads'">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>
      </ng-container>
      <ng-container *ngSwitchCase="'download'">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>
      </ng-container>
      <ng-container *ngSwitchCase="'share-2'">
        <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>
      </ng-container>
      <ng-container *ngSwitchCase="'social-hub'">
        <circle cx="6" cy="12" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="m8.7 10.7 6.6-3.4M8.7 13.3l6.6 3.4"/>
      </ng-container>

      <!-- Settings & Governance -->
      <ng-container *ngSwitchCase="'settings'">
        <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 012.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33h.09A1.65 1.65 0 008.91 3.09V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51h.09a1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v.09a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
      </ng-container>
      <ng-container *ngSwitchCase="'activity'">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
      </ng-container>
      <ng-container *ngSwitchCase="'audit-logs'">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 15l2 2 4-4"/>
      </ng-container>

      <!-- Default Fallback -->
      <ng-container *ngSwitchDefault>
        <circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>
      </ng-container>
    </svg>
  `,
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 0;
    }
    .j-icon-svg {
      display: block;
      vertical-align: middle;
    }
  `]
})
export class IconComponent {
  @Input() name = 'layers';
  @Input() size: number | string = 16;

  get normalizedName(): string {
    return (this.name || 'layers').trim().toLowerCase();
  }
}
