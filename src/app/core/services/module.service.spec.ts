import { TestBed } from '@angular/core/testing';
import { of, firstValueFrom } from 'rxjs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { provideRouter } from '@angular/router';
import { ModuleService } from './module.service';
import { ApiService } from './api.service';
import { AppModuleItem, ModulesResponse } from '../models/module.model';

describe('ModuleService', () => {
  let service: ModuleService;
  let apiMock: { get: ReturnType<typeof vi.fn> };

  const mockModules: AppModuleItem[] = [
    {
      moduleCode: 'ACTIVITY',
      name: 'Activity',
      route: '/operations/activity',
      category: 'Operations',
      categoryOrder: 2,
      placement: 'sidebar',
      displayOrder: 0,
      isCore: true,
      isPremium: false,
    },
    {
      moduleCode: 'DEPARTMENTSD',
      name: 'Departments',
      route: '/organizations/departments',
      category: 'Organization',
      categoryOrder: 0,
      placement: 'sidebar',
      displayOrder: 6,
      isCore: true,
      isPremium: false,
    },
    {
      moduleCode: 'BILLING_AND_SUBSCRIPTIONS',
      name: 'Billing & Subscriptions',
      route: '/subscription',
      category: 'Settings',
      categoryOrder: 5,
      placement: 'sidebar',
      displayOrder: 0,
      isCore: true,
      isPremium: false,
    },
    {
      moduleCode: 'PROFILE',
      name: 'Profile',
      route: '/organizations/user-profile',
      category: 'Organization',
      categoryOrder: 0,
      placement: 'sidebar',
      displayOrder: 1,
      isCore: true,
      isPremium: false,
    },
    {
      moduleCode: 'ROLES',
      name: 'Roles',
      route: '/roles',
      category: 'Management',
      categoryOrder: 4,
      placement: 'sidebar',
      displayOrder: 0,
      isCore: true,
      isPremium: false,
    },
  ];

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('access_token', 'mock_token_123');
    apiMock = {
      get: vi.fn().mockReturnValue(of({ success: true, data: mockModules } as ModulesResponse)),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        ModuleService,
        { provide: ApiService, useValue: apiMock },
      ],
    });

    service = TestBed.inject(ModuleService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should match DEPARTMENTS route and code when backend returns DEPARTMENTSD', async () => {
    await firstValueFrom(service.loadModules(true));
    expect(service.hasModule('DEPARTMENTS')).toBe(true);
    expect(service.hasModule('DEPARTMENTSD')).toBe(true);
    expect(service.hasRouteAccess('/app/organizations/departments')).toBe(true);
  });

  it('should match BILLING_AND_SUBSCRIPTIONS when checking SUBSCRIPTION', async () => {
    await firstValueFrom(service.loadModules(true));
    expect(service.hasModule('SUBSCRIPTION')).toBe(true);
    expect(service.hasModule('BILLING_AND_SUBSCRIPTIONS')).toBe(true);
    expect(service.hasRouteAccess('/app/subscription')).toBe(true);
  });

  it('should order categories strictly as per categoryOrder ascending', async () => {
    await firstValueFrom(service.loadModules(true));
    const groups = service.sidebarGroupedByCategory();

    expect(groups.length).toBe(4);
    // 1st group: Organization (categoryOrder = 0)
    expect(groups[0].category).toBe('Organization');
    expect(groups[0].categoryOrder).toBe(0);

    // 2nd group: Operations (categoryOrder = 2)
    expect(groups[1].category).toBe('Operations');
    expect(groups[1].categoryOrder).toBe(2);

    // 3rd group: Management (categoryOrder = 4)
    expect(groups[2].category).toBe('Management');
    expect(groups[2].categoryOrder).toBe(4);

    // 4th group: Settings (categoryOrder = 5)
    expect(groups[3].category).toBe('Settings');
    expect(groups[3].categoryOrder).toBe(5);
  });
});
