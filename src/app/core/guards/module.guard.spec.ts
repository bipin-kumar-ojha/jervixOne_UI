import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { of, firstValueFrom, isObservable } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { moduleGuard } from './module.guard';
import { ModuleService } from '../services/module.service';
import { AlertService } from '../services/alert.service';
import { AuthService } from '../services/auth.service';

describe('moduleGuard', () => {
  let moduleServiceMock: {
    modules: ReturnType<typeof vi.fn>;
    loaded: ReturnType<typeof vi.fn>;
    loadModules: ReturnType<typeof vi.fn>;
    hasModule: ReturnType<typeof vi.fn>;
    hasRouteAccess: ReturnType<typeof vi.fn>;
  };
  let alertServiceMock: {
    warning: ReturnType<typeof vi.fn>;
  };
  let authServiceMock: {
    isLoggedIn: ReturnType<typeof vi.fn>;
  };
  let routerMock: {
    createUrlTree: ReturnType<typeof vi.fn>;
  };
  const mockUrlTree = { toString: () => '/app/home' } as UrlTree;

  beforeEach(() => {
    moduleServiceMock = {
      modules: vi.fn().mockReturnValue([{ moduleCode: 'EMPLOYEES' }]),
      loaded: vi.fn(),
      loadModules: vi.fn().mockReturnValue(of([{ moduleCode: 'EMPLOYEES' }])),
      hasModule: vi.fn(),
      hasRouteAccess: vi.fn(),
    };
    alertServiceMock = {
      warning: vi.fn(),
    };
    authServiceMock = {
      isLoggedIn: vi.fn().mockReturnValue(true),
    };
    routerMock = {
      createUrlTree: vi.fn().mockReturnValue(mockUrlTree),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: ModuleService, useValue: moduleServiceMock },
        { provide: AlertService, useValue: alertServiceMock },
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
      ],
    });
  });

  it('should allow access when route is permitted', () => {
    moduleServiceMock.loaded.mockReturnValue(true);
    moduleServiceMock.hasRouteAccess.mockReturnValue(true);

    const route = { data: {} } as unknown as ActivatedRouteSnapshot;
    const state = { url: '/app/employees' } as RouterStateSnapshot;

    const result = TestBed.runInInjectionContext(() => moduleGuard(route, state));
    expect(result).toBe(true);
  });

  it('should block access and redirect to /app/home when route is not permitted', () => {
    moduleServiceMock.loaded.mockReturnValue(true);
    moduleServiceMock.hasRouteAccess.mockReturnValue(false);

    const route = { data: {} } as unknown as ActivatedRouteSnapshot;
    const state = { url: '/app/invoice' } as RouterStateSnapshot;

    const result = TestBed.runInInjectionContext(() => moduleGuard(route, state));
    expect(result).toBe(mockUrlTree);
    expect(routerMock.createUrlTree).toHaveBeenCalledWith(['/app/home']);
    expect(alertServiceMock.warning).toHaveBeenCalledWith(
      'Access Restricted',
      'This module is currently inactive or not available for your organization.'
    );
  });

  it('should block access when explicit moduleCode is not active', () => {
    moduleServiceMock.loaded.mockReturnValue(true);
    moduleServiceMock.hasModule.mockReturnValue(false);

    const route = { data: { moduleCode: 'ATTENDANCE' } } as unknown as ActivatedRouteSnapshot;
    const state = { url: '/app/attendance' } as RouterStateSnapshot;

    const result = TestBed.runInInjectionContext(() => moduleGuard(route, state));
    expect(result).toBe(mockUrlTree);
    expect(routerMock.createUrlTree).toHaveBeenCalledWith(['/app/home']);
    expect(alertServiceMock.warning).toHaveBeenCalledWith(
      'Access Restricted',
      'This module is currently inactive or not available for your organization.'
    );
  });

  it('should allow access when explicit moduleCode is active', () => {
    moduleServiceMock.loaded.mockReturnValue(true);
    moduleServiceMock.hasModule.mockReturnValue(true);

    const route = { data: { moduleCode: 'EMPLOYEES' } } as unknown as ActivatedRouteSnapshot;
    const state = { url: '/app/organizations/employees' } as RouterStateSnapshot;

    const result = TestBed.runInInjectionContext(() => moduleGuard(route, state));
    expect(result).toBe(true);
  });

  it('should load modules asynchronously on direct refresh if not yet loaded', async () => {
    moduleServiceMock.loaded.mockReturnValue(false);
    moduleServiceMock.hasRouteAccess.mockReturnValue(true);

    const route = { data: {} } as unknown as ActivatedRouteSnapshot;
    const state = { url: '/app/employees' } as RouterStateSnapshot;

    const guardResult = TestBed.runInInjectionContext(() => moduleGuard(route, state));
    expect(isObservable(guardResult)).toBe(true);
    const result = await firstValueFrom(guardResult as any);
    expect(moduleServiceMock.loadModules).toHaveBeenCalled();
    expect(result).toBe(true);
  });

  it('should always permit home route to avoid infinite loops', () => {
    moduleServiceMock.loaded.mockReturnValue(true);
    moduleServiceMock.hasRouteAccess.mockReturnValue(false);

    const route = { data: {} } as unknown as ActivatedRouteSnapshot;
    const state = { url: '/app/home' } as RouterStateSnapshot;

    const result = TestBed.runInInjectionContext(() => moduleGuard(route, state));
    expect(result).toBe(true);
  });
});
