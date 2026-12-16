import { CommonModule, CurrencyPipe, TitleCasePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SubscriptionService } from '../../../../core/services/subscription.service';
import { AvailablePlan, SubscriptionUsage } from '../../../../core/models/subscription.model';
import { IconComponent } from '../../../../shared/components/icon.component';
import { AlertService } from '../../../../core/services/alert.service';
import { PaymentService } from '../../../../core/services/payment.service';
import { RazorpayCheckoutResponse, RazorpayOrderResponse } from '../../../../core/models/razorpay.model';

export interface FormattedModuleItem {
  name: string;
  icon: string;
  raw: string;
}

export interface ModuleCategorySection {
  category: string;
  categoryKey: string;
  icon: string;
  modules: FormattedModuleItem[];
}

@Component({
  selector: 'app-subscription-overview',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe, TitleCasePipe, IconComponent],
  templateUrl: './subscription-overview.html',
  styleUrl: './subscription-overview.scss',
})
export class SubscriptionOverview implements OnInit {
  readonly subscriptionService = inject(SubscriptionService);
  private alertService = inject(AlertService);
  private paymentService = inject(PaymentService);
  // View state: 'overview' vs 'plans'
  readonly currentView = signal<'overview' | 'plans'>('overview');
  readonly renewalOpen = signal(false);

  // Set of plan IDs whose full module explorer is expanded
  readonly expandedPlanIds = signal<Set<string>>(new Set<string>());

  // Filter search queries per plan ID
  readonly planSearchQueries = signal<Record<string, string>>({});

  ngOnInit(): void {
    this.subscriptionService.load().subscribe({ error: () => undefined });
    // Pre-fetch available plans so switching views is instantaneous
    this.subscriptionService.loadAvailablePlans().subscribe({ error: () => undefined });
  }

  showPlans(): void {
    this.currentView.set('plans');
    this.subscriptionService.loadAvailablePlans(true).subscribe({ error: () => undefined });
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch { }
    }
  }

  showOverview(): void {
    this.currentView.set('overview');
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch { }
    }
  }

  retry(): void {
    this.subscriptionService.refresh().subscribe({ error: () => undefined });
  }

  retryPlans(): void {
    this.subscriptionService.loadAvailablePlans(true).subscribe({ error: () => undefined });
  }

  togglePlanExpand(planId: string): void {
    const current = new Set(this.expandedPlanIds());
    if (current.has(planId)) {
      current.delete(planId);
    } else {
      current.add(planId);
    }
    this.expandedPlanIds.set(current);
  }

  isPlanExpanded(planId: string): boolean {
    return this.expandedPlanIds().has(planId);
  }

  setPlanSearch(planId: string, query: string): void {
    const queries = { ...this.planSearchQueries() };
    queries[planId] = query;
    this.planSearchQueries.set(queries);
  }

  getPlanSearch(planId: string): string {
    return this.planSearchQueries()[planId] || '';
  }

  planPrice(plan: AvailablePlan): number {
    const pricing = plan.pricing;
    if (typeof pricing === 'number') return pricing;
    if (!pricing) return 0;
    const value =
      pricing['monthly'] ??
      pricing['amount'] ??
      pricing['basePrice'] ??
      Object.values(pricing).find((item) => typeof item === 'number');
    return typeof value === 'number' ? value : 0;
  }

  planCycle(plan: AvailablePlan): string {
    return typeof plan.pricing === 'object' && plan.pricing?.['billingCycle']
      ? String(plan.pricing['billingCycle'])
      : 'month';
  }

  cleanModuleName(raw: string): string {
    if (!raw) return '';
    const trimmed = raw.trim();

    const customMap: Record<string, string> = {
      billing_and_subscriptions: 'Billing & Subscriptions',
      billing_and_subscription: 'Billing & Subscriptions',
      departmentsd: 'Departments',
      departments: 'Departments',
      department: 'Departments',
      employees: 'Employees',
      employee: 'Employees',
      designations: 'Designations',
      designation: 'Designations',
      teams: 'Teams',
      team: 'Teams',
      leave_management: 'Leave Management',
      leaves: 'Leaves',
      leave: 'Leave Management',
      support_tickets: 'Support Tickets',
      support_ticket: 'Support Tickets',
      support: 'Support Tickets',
      task_assignment: 'Task Assignment',
      task_assignments: 'Task Assignment',
      task_management: 'Task Management',
      tasks: 'Tasks',
      projects: 'Projects',
      attendance: 'Attendance',
      activity: 'Activity Tracking',
      company_profile: 'Company Profile',
      profile: 'User Profile',
      roles: 'Roles & Permissions',
      users: 'Users Management',
      users_roles: 'Users & Roles',
      organization_structure: 'Organization Structure',
      reports: 'Reports & Analytics',
      timesheets: 'Timesheets & Reports',
      hr_handbook: 'HR Handbook',
      holiday_calendar: 'Holiday Calendar',
      holidays: 'Holiday Calendar',
      knowledge_base: 'Knowledge Base',
      announcement: 'Announcements',
      announcements: 'Announcements',
      downloads: 'Downloads & Assets',
      payroll: 'Payroll Management',
      payslip: 'Payslip Generator',
      salary_components: 'Salary Components',
      salary_templates: 'Salary Templates',
      social_hub: 'Social Hub',
      audit_logs: 'Audit Logs & Governance',
      settings: 'System Settings',
      system_settings: 'System Settings',
      dashboard: 'Dashboard & Overview',
    };

    const lower = trimmed.toLowerCase();
    if (customMap[lower]) {
      return customMap[lower];
    }

    return trimmed
      .replace(/[_-]+/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .split(' ')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }

  resolveModuleIcon(name: string): string {
    const lower = (name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (lower.includes('bill') || lower.includes('subscri') || lower.includes('invoice')) return 'subscription';
    if (lower.includes('employ')) return 'employees';
    if (lower.includes('depart')) return 'departments';
    if (lower.includes('team')) return 'teams';
    if (lower.includes('designat')) return 'designations';
    if (lower.includes('attend')) return 'attendance';
    if (lower.includes('leave')) return 'leave-management';
    if (lower.includes('project')) return 'projects';
    if (lower.includes('task')) return 'tasks';
    if (lower.includes('report') || lower.includes('timesheet')) return 'reports';
    if (lower.includes('activ')) return 'activity';
    if (lower.includes('role')) return 'roles';
    if (lower.includes('user')) return 'user';
    if (lower.includes('support') || lower.includes('ticket')) return 'support-tickets';
    if (lower.includes('handbook')) return 'hr-handbook';
    if (lower.includes('holiday') || lower.includes('calendar')) return 'holidays';
    if (lower.includes('knowledg')) return 'knowledge-base';
    if (lower.includes('announc')) return 'announcements';
    if (lower.includes('download')) return 'downloads';
    if (lower.includes('company') || lower.includes('structur')) return 'company-profile';
    if (lower.includes('profile')) return 'profile';
    if (lower.includes('audit')) return 'audit-logs';
    if (lower.includes('setting')) return 'settings';
    if (lower.includes('pay') || lower.includes('salary') || lower.includes('coin')) return 'coins';
    if (lower.includes('dash')) return 'dashboard';
    return 'layers';
  }

  resolveModuleCategory(name: string): string {
    const lower = (name || '').toLowerCase();
    if (
      lower.includes('employ') ||
      lower.includes('depart') ||
      lower.includes('team') ||
      lower.includes('designat') ||
      lower.includes('profile') ||
      lower.includes('structur') ||
      lower.includes('organ') ||
      lower.includes('dash')
    ) {
      return 'Organization';
    }
    if (
      lower.includes('project') ||
      lower.includes('task') ||
      lower.includes('report') ||
      lower.includes('attend') ||
      lower.includes('leave') ||
      lower.includes('activ') ||
      lower.includes('timesheet')
    ) {
      return 'Operations';
    }
    if (lower.includes('user') || lower.includes('role') || lower.includes('audit') || lower.includes('permiss')) {
      return 'Management';
    }
    if (
      lower.includes('bill') ||
      lower.includes('subscri') ||
      lower.includes('pay') ||
      lower.includes('salary') ||
      lower.includes('invoice') ||
      lower.includes('setting')
    ) {
      return 'Finance & Settings';
    }
    if (
      lower.includes('support') ||
      lower.includes('ticket') ||
      lower.includes('handbook') ||
      lower.includes('holiday') ||
      lower.includes('knowledg') ||
      lower.includes('announc') ||
      lower.includes('download')
    ) {
      return 'Workspace & Support';
    }
    return 'Core Features';
  }

  getGroupedModules(features: string[], searchQuery = ''): ModuleCategorySection[] {
    if (!features || !features.length) return [];

    const query = (searchQuery || '').trim().toLowerCase();
    const map = new Map<string, FormattedModuleItem[]>();

    const categoryIcons: Record<string, string> = {
      Organization: 'building-2',
      Operations: 'folder-kanban',
      Management: 'roles',
      'Finance & Settings': 'subscription',
      'Workspace & Support': 'life-buoy',
      'Core Features': 'layers',
    };

    for (const raw of features) {
      const cleanName = this.cleanModuleName(raw);
      if (query && !cleanName.toLowerCase().includes(query) && !raw.toLowerCase().includes(query)) {
        continue;
      }

      const cat = this.resolveModuleCategory(raw);
      const icon = this.resolveModuleIcon(raw);

      if (!map.has(cat)) {
        map.set(cat, []);
      }
      map.get(cat)!.push({ name: cleanName, icon, raw });
    }

    const orderPreference = [
      'Organization',
      'Operations',
      'Management',
      'Finance & Settings',
      'Workspace & Support',
      'Core Features',
    ];

    const sections: ModuleCategorySection[] = [];
    for (const cat of orderPreference) {
      if (map.has(cat)) {
        sections.push({
          category: cat,
          categoryKey: cat.toUpperCase().replace(/\s+/g, '_'),
          icon: categoryIcons[cat] || 'folder',
          modules: map.get(cat)!,
        });
      }
    }

    // Add any remaining categories
    for (const [cat, items] of map.entries()) {
      if (!orderPreference.includes(cat)) {
        sections.push({
          category: cat,
          categoryKey: cat.toUpperCase().replace(/\s+/g, '_'),
          icon: categoryIcons[cat] || 'folder',
          modules: items,
        });
      }
    }

    return sections;
  }

  getTopHighlights(features: string[]): FormattedModuleItem[] {
    if (!features || !features.length) return [];

    const highlights: FormattedModuleItem[] = [];
    const seen = new Set<string>();

    const preferred = [
      'Dashboard',
      'Activity',
      'Employees',
      'Departments',
      'Attendance',
      'Leave_management',
      'Projects',
      'Task_assignment',
      'Roles',
      'Billing_and_subscriptions',
      'Support_tickets',
      'Reports',
    ];

    for (const pref of preferred) {
      const match = features.find(
        (f) => f.toLowerCase() === pref.toLowerCase() || f.toLowerCase().includes(pref.toLowerCase())
      );
      if (match && !seen.has(match)) {
        seen.add(match);
        highlights.push({
          name: this.cleanModuleName(match),
          icon: this.resolveModuleIcon(match),
          raw: match,
        });
        if (highlights.length >= 5) break;
      }
    }

    // If fewer than 4 highlights, fill from features
    if (highlights.length < 4) {
      for (const f of features) {
        if (!seen.has(f)) {
          seen.add(f);
          highlights.push({
            name: this.cleanModuleName(f),
            icon: this.resolveModuleIcon(f),
            raw: f,
          });
          if (highlights.length >= 5) break;
        }
      }
    }

    return highlights;
  }

  getCategoryPills(features: string[]): { category: string; count: number }[] {
    if (!features || !features.length) return [];
    const counts = new Map<string, number>();

    for (const f of features) {
      const cat = this.resolveModuleCategory(f);
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }

    const pills: { category: string; count: number }[] = [];
    for (const [category, count] of counts.entries()) {
      pills.push({ category, count });
    }
    return pills;
  }

  selectPlan(plan: AvailablePlan): void {
    if (plan.isCurrentPlan) return;

    this.alertService
      .confirm(
        `Upgrade to ${plan.name}?`,
        `You will be upgraded to the ${plan.name} with expanded module capacity and limits.`,
        'Proceed to Payment'
      )
      .then((confirmed) => {
        if (!confirmed) return;

        this.createPaymentOrder(plan);
      });
  }

  private createPaymentOrder(plan: AvailablePlan): void {
    this.paymentService
      .createOrder(plan.id, 'monthly')
      .subscribe({
        next: (response) => {
          this.openRazorpayCheckout(response.data, plan);
        },
        error: (error) => {
          this.alertService.error(
            'Payment Error',
            error?.error?.message || 'Unable to create payment order.'
          );
        },
      });
  }

  private openRazorpayCheckout(
    order: RazorpayOrderResponse['data'],
    plan: AvailablePlan
  ): void {

    if (!window.Razorpay) {
      this.alertService.error(
        'Payment Error',
        'Razorpay Checkout could not be loaded.'
      );
      return;
    }

    const options = {
      key: order.keyId,

      amount: order.amount,

      currency: order.currency,

      name: 'Jervix Technologies',

      description: `${plan.name} - ${order.billingCycle}`,

      order_id: order.orderId,

      prefill: {
        name: 'Bipin Kumar',
      },

      notes: {
        planId: order.plan.id,
        billingCycle: order.billingCycle,
        paymentId: order.paymentId,
      },

      theme: {
        color: '#000000',
      },

      handler: (response: RazorpayCheckoutResponse) => {
        console.log('Razorpay Payment Success:', response);

        this.handlePaymentSuccess(response);
      },

      modal: {
        ondismiss: () => {
          console.log('Razorpay checkout closed');
        },
      },
    };

    const razorpay = new window.Razorpay(options);

    razorpay.on('payment.failed', (response: any) => {
      console.error('Razorpay Payment Failed:', response);

      this.alertService.error(
        'Payment Failed',
        response?.error?.description || 'Payment could not be completed.'
      );
    });

    razorpay.open();
  }

  private handlePaymentSuccess(
    response: RazorpayCheckoutResponse
  ): void {

    this.paymentService
      .verifyPayment({
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_order_id: response.razorpay_order_id,
        razorpay_signature: response.razorpay_signature,
      })
      .subscribe({
        next: () => {
          this.alertService.success(
            'Payment Successful',
            'Your subscription has been activated successfully.'
          );

          this.subscriptionService.refresh().subscribe({
            error: () => undefined,
          });

          this.showOverview();
        },

        error: (error) => {
          this.alertService.error(
            'Payment Verification Failed',
            error?.error?.message ||
            'Payment was received but could not be verified.'
          );
        },
      });
  }


  usageTone(usage: SubscriptionUsage): string {
    if (usage.limit === null) return 'normal';
    return usage.percentage >= 100 ? 'danger' : usage.percentage >= 80 ? 'warning' : 'normal';
  }

  date(value?: string | null): string {
    return value
      ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
      : '—';
  }

  limit(value: number | null): string {
    return value === null ? 'Unlimited' : String(value);
  }

  canRenew(): boolean {
    const data = this.subscriptionService.subscription();
    if (!data) return false;
    const end = data.billing.subscriptionEndAt ? new Date(data.billing.subscriptionEndAt).getTime() : Infinity;
    return data.plan.basePrice > 0 || ['expired', 'past_due'].includes(data.status) || end - Date.now() < 14 * 86400000;
  }
}
