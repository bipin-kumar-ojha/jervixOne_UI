import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './onboarding.html',
  styleUrl: './onboarding.scss',
})
export class Onboarding implements OnInit {

  private router = inject(Router);

  orgName     = '';
  adminName   = '';
  currentYear = new Date().getFullYear();

  features = [
    {
      icon: 'shield',
      title: 'Enterprise Security',
      desc: 'Role-based access control with full audit logging'
    },
    {
      icon: 'users',
      title: 'Team Management',
      desc: 'Invite members, assign roles and manage permissions'
    },
    {
      icon: 'chart',
      title: 'Operations Hub',
      desc: 'Unified dashboard for tasks, workflows and reports'
    },
    {
      icon: 'bolt',
      title: 'Smart Automation',
      desc: 'Automate repetitive processes across your organization'
    },
  ];

  ngOnInit(): void {
    this.orgName   = sessionStorage.getItem('org_name')   ?? 'Your Organization';
    this.adminName = sessionStorage.getItem('admin_name') ?? '';

    // ✅ Clear sessionStorage after reading
    sessionStorage.removeItem('org_name');
    sessionStorage.removeItem('admin_name');
    sessionStorage.removeItem('activation_email');
    sessionStorage.removeItem('admin_mobile');
  }

  goToLogin(): void {
    // ✅ UPDATED: Redirects to login — user logs in → system checks
    // org status → if inactive → /auth/activate automatically
    this.router.navigate(['/auth/login']);
  }
}