import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SubscriptionOverview } from './subscription-overview';
import { SubscriptionService } from '../../../../core/services/subscription.service';
import { AlertService } from '../../../../core/services/alert.service';
import { AvailablePlan, SubscriptionData } from '../../../../core/models/subscription.model';

describe('SubscriptionOverview', () => {
  let component: SubscriptionOverview;
  let fixture: ComponentFixture<SubscriptionOverview>;
  let subscriptionServiceMock: any;
  let alertServiceMock: any;

  const mockSubscription: SubscriptionData = {
    subscriptionId: 'sub_123',
    status: 'active',
    plan: {
      id: 'plan_free',
      name: 'Free Plan',
      code: 'FREE',
      description: 'Free tier testing',
      basePrice: 0,
    },
    billing: {
      currency: 'INR',
      basePrice: 0,
      effectivePrice: 0,
      billingCycle: 'month',
      autoRenew: false,
      subscriptionStartAt: '2026-01-01',
      subscriptionEndAt: '2026-12-31',
      nextRenewalDate: '2026-12-31',
    },
    limits: {
      users: 5,
      employees: 5,
      storageGB: 5,
      socialAccounts: 1,
    },
    usage: {
      users: { current: 1, limit: 5, remaining: 4, percentage: 20 },
      employees: { current: 2, limit: 5, remaining: 3, percentage: 40 },
    },
    features: ['Dashboard', 'Employees', 'Departments'],
  };

  const mockAvailablePlans: AvailablePlan[] = [
    {
      id: 'plan_free',
      name: 'Free',
      code: 'FREE',
      description: 'Basic tier',
      pricing: 0,
      currency: 'INR',
      limits: { users: 5, employees: 5, storageGB: 5, socialAccounts: 1 },
      features: ['Dashboard', 'Employees', 'Departments'],
      isCurrentPlan: true,
    },
    {
      id: 'plan_founding',
      name: 'Founding Partner Plan',
      code: 'FOUNDING_PARTNER',
      description: 'Full access tier',
      pricing: 1499,
      currency: 'INR',
      limits: { users: 50, employees: 50, storageGB: 50, socialAccounts: 10 },
      features: [
        'Activity',
        'Billing_and_subscriptions',
        'Profile',
        'Roles',
        'Designations',
        'Reports',
        'Users',
        'Leave_management',
        'Support_tickets',
        'Attendance',
        'Projects',
        'Teams',
        'Departmentsd',
        'Task_assignment',
        'Employees',
        'Dashboard',
      ],
      isCurrentPlan: false,
    },
  ];

  beforeEach(async () => {
    subscriptionServiceMock = {
      subscription: vi.fn().mockReturnValue(mockSubscription),
      availablePlans: vi.fn().mockReturnValue(mockAvailablePlans),
      loading: vi.fn().mockReturnValue(false),
      error: vi.fn().mockReturnValue(null),
      plansLoading: vi.fn().mockReturnValue(false),
      plansError: vi.fn().mockReturnValue(null),
      load: vi.fn().mockReturnValue(of({ success: true, data: mockSubscription })),
      refresh: vi.fn().mockReturnValue(of({ success: true, data: mockSubscription })),
      loadAvailablePlans: vi.fn().mockReturnValue(of({ success: true, data: { plans: mockAvailablePlans } })),
    };

    alertServiceMock = {
      confirm: vi.fn().mockResolvedValue(true),
      success: vi.fn().mockResolvedValue(true),
      warning: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [SubscriptionOverview],
      providers: [
        { provide: SubscriptionService, useValue: subscriptionServiceMock },
        { provide: AlertService, useValue: alertServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SubscriptionOverview);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create in overview mode by default', () => {
    expect(component).toBeTruthy();
    expect(component.currentView()).toBe('overview');
  });

  it('should switch to in-place plans view when showPlans() is called', () => {
    component.showPlans();
    expect(component.currentView()).toBe('plans');
    expect(subscriptionServiceMock.loadAvailablePlans).toHaveBeenCalledWith(true);
  });

  it('should switch back to overview when showOverview() is called', () => {
    component.showPlans();
    expect(component.currentView()).toBe('plans');
    component.showOverview();
    expect(component.currentView()).toBe('overview');
  });

  it('should group and format module features into structured categories', () => {
    const rawFeatures = [
      'Activity',
      'Billing_and_subscriptions',
      'Profile',
      'Roles',
      'Attendance',
      'Departmentsd',
    ];
    const grouped = component.getGroupedModules(rawFeatures);
    expect(grouped.length).toBeGreaterThan(0);

    const orgSection = grouped.find((g) => g.category === 'Organization');
    expect(orgSection).toBeTruthy();
    expect(orgSection?.modules.some((m) => m.name === 'Departments')).toBe(true);

    const opsSection = grouped.find((g) => g.category === 'Operations');
    expect(opsSection).toBeTruthy();
    expect(opsSection?.modules.some((m) => m.name === 'Activity Tracking')).toBe(true);
  });

  it('should toggle plan module explorer accordion', () => {
    expect(component.isPlanExpanded('plan_founding')).toBe(false);
    component.togglePlanExpand('plan_founding');
    expect(component.isPlanExpanded('plan_founding')).toBe(true);
    component.togglePlanExpand('plan_founding');
    expect(component.isPlanExpanded('plan_founding')).toBe(false);
  });
});
