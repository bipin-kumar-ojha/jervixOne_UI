import { TestBed } from '@angular/core/testing';
import { of, firstValueFrom, Observable } from 'rxjs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Router, NavigationEnd } from '@angular/router';
import { HeaderNavigationService } from './header-navigation.service';
import { ApiService } from './api.service';
import { ModuleService } from './module.service';
import { NavigationApiResponse } from '../models/navigation.models';

describe('HeaderNavigationService', () => {
  let service: HeaderNavigationService;
  let apiMock: { get: ReturnType<typeof vi.fn> };
  let routerMock: { events: Observable<any>; url: string };
  let moduleServiceMock: { modules: ReturnType<typeof vi.fn>; resolveAppRoute: ReturnType<typeof vi.fn> };

  const mockNavigationData = {
    categories: [
      {
        _id: 'cat_ops_01',
        name: 'Operations',
        categoryKey: 'OPERATIONS',
        icon: 'calendar-check',
        placement: 'sidebar' as const,
        displayOrder: 0,
        modules: [
          {
            _id: 'mod_att_01',
            name: 'Attendance',
            moduleCode: 'ATTENDANCE',
            route: '/attendance',
            description: 'Clock in/out',
            icon: 'calendar-check',
            isCore: true,
            isPremium: false,
            displayOrder: 0,
            badge: null,
          },
          {
            _id: 'mod_leave_02',
            name: 'Leave Management',
            moduleCode: 'LEAVE',
            route: '/leaves',
            description: 'Leave requests',
            icon: 'calendar',
            isCore: false,
            isPremium: false,
            displayOrder: 1,
            badge: null,
          },
        ],
      },
      {
        _id: 'cat_fin_02',
        name: 'Finance & Payroll',
        categoryKey: 'FINANCE',
        icon: 'credit-card',
        placement: 'sidebar' as const,
        displayOrder: 1,
        modules: [
          {
            _id: 'mod_pay_01',
            name: 'Payroll Processing',
            moduleCode: 'PAYROLL',
            route: '/payroll',
            description: 'Run salaries',
            icon: 'card',
            isCore: false,
            isPremium: true,
            displayOrder: 0,
            badge: 'Pro',
          },
        ],
      },
    ],
    standaloneModules: [
      {
        _id: 'mod_dash_01',
        name: 'Dashboard',
        moduleCode: 'DASHBOARD',
        route: '/dashboard',
        icon: 'layout-dashboard',
        isCore: true,
        displayOrder: 0,
      },
    ],
  };

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('access_token', 'mock_token_123');

    apiMock = {
      get: vi.fn().mockReturnValue(of({ success: true, data: mockNavigationData } as NavigationApiResponse)),
    };

    routerMock = {
      events: of(new NavigationEnd(1, '/app/attendance', '/app/attendance')),
      url: '/app/attendance',
    };

    moduleServiceMock = {
      modules: vi.fn().mockReturnValue([]),
      resolveAppRoute: vi.fn().mockImplementation((r: string) => {
        if (r === '/dashboard') return '/app/home';
        if (r.startsWith('/app/')) return r;
        return r.startsWith('/') ? `/app${r}` : `/app/${r}`;
      }),
    };

    TestBed.configureTestingModule({
      providers: [
        HeaderNavigationService,
        { provide: ApiService, useValue: apiMock },
        { provide: Router, useValue: routerMock },
        { provide: ModuleService, useValue: moduleServiceMock },
      ],
    });

    service = TestBed.inject(HeaderNavigationService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should be created and initialized', () => {
    expect(service).toBeTruthy();
  });

  it('should fetch and set navigation hierarchy on fetchNavigation()', async () => {
    const result = await firstValueFrom(service.fetchNavigation(true));
    expect(result).toBeTruthy();
    expect(service.categories().length).toBe(2);
    expect(service.standaloneModules().length).toBe(1);

    expect(service.categories()[0].name).toBe('Operations');
    expect(service.categories()[0].modules.length).toBe(2);
    expect(service.standaloneModules()[0].name).toBe('Dashboard');
  });

  it('should detect active category and active module based on current URL', async () => {
    await firstValueFrom(service.fetchNavigation(true));

    // currentUrl is '/app/attendance', which matches Attendance module under Operations category
    expect(service.isCategoryActive('cat_ops_01')).toBe(true);
    expect(service.isCategoryActive('cat_fin_02')).toBe(false);
    expect(service.isModuleActive('/attendance')).toBe(true);
    expect(service.isModuleActive('/payroll')).toBe(false);
  });

  it('should clear navigation on clearNavigation()', async () => {
    await firstValueFrom(service.fetchNavigation(true));
    expect(service.categories().length).toBe(2);

    service.clearNavigation();
    expect(service.categories().length).toBe(0);
    expect(service.standaloneModules().length).toBe(0);
    expect(service.loaded()).toBe(false);
  });
});
