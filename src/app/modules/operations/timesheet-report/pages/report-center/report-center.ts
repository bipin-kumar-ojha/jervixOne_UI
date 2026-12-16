import { Component } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';

interface ReportOption {
  title: string;
  description: string;
  icon: string;
  route?: string;
}

@Component({
  selector: 'app-report-center',
  standalone: true,
  imports: [RouterLink, NgTemplateOutlet],
  templateUrl: './report-center.html',
  styleUrl: './report-center.scss',
})
export class ReportCenter {
  readonly reports: ReportOption[] = [
    {
      title: 'Employee Report',
      description: 'View employee profiles, roles, departments, and employment details.',
      icon: 'employee',
    },
    {
      title: 'Attendance Report',
      description: 'Review attendance records, working days, late arrivals, and absences.',
      icon: 'attendance',
    },
    {
      title: 'Leave Report',
      description: 'Track leave requests, balances, approvals, and employee availability.',
      icon: 'leave',
    },
    {
      title: 'Project Report',
      description: 'Monitor project ownership, progress, timelines, and delivery status.',
      icon: 'project',
    },
    {
      title: 'Task Report',
      description: 'Analyze assigned, in-progress, completed, and overdue tasks.',
      icon: 'task',
    },
    {
      title: 'Time Tracking Report',
      description: 'Compare estimated and logged time across employees, projects, and tasks.',
      icon: 'time',
      route: 'time-tracking',
    },
    {
      title: 'Support Ticket Report',
      description: 'Review ticket volume, priority, ownership, and resolution progress.',
      icon: 'support',
    },
    {
      title: 'Payroll Report',
      description: 'Summarize payroll, earnings, deductions, and salary statements.',
      icon: 'payroll',
    },
  ];
}
