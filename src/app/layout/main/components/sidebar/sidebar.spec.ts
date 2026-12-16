import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Sidebar } from './sidebar';
import { ModuleService } from '../../../../core/services/module.service';
import { ApiService } from '../../../../core/services/api.service';

describe('Sidebar', () => {
  let component: Sidebar;
  let fixture: ComponentFixture<Sidebar>;
  let apiMock: { get: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    localStorage.setItem('access_token', 'mock_token_123');
    apiMock = {
      get: vi.fn().mockReturnValue(of({
        success: true,
        data: [
          {
            moduleCode: 'DASHBOARD',
            name: 'Dashboard',
            route: '/dashboard',
            icon: 'layout-dashboard',
            category: 'Organization',
            placement: 'sidebar',
            displayOrder: 0,
            isCore: true,
            isPremium: false,
          },
          {
            moduleCode: 'PAYROLL',
            name: 'Payroll',
            route: '/payroll',
            icon: 'wallet',
            category: 'Finance',
            placement: 'sidebar',
            displayOrder: 10,
            isCore: false,
            isPremium: true,
          },
          {
            moduleCode: 'HR_HANDBOOK',
            name: 'HR Handbook',
            route: '/hr-handbook',
            icon: 'book-open',
            category: 'Engagement',
            placement: 'workspace',
            displayOrder: 21,
            isCore: false,
            isPremium: false,
          },
        ]
      }))
    };

    await TestBed.configureTestingModule({
      imports: [Sidebar],
      providers: [
        provideRouter([]),
        ModuleService,
        { provide: ApiService, useValue: apiMock },
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Sidebar);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should toggle workspace more menu', () => {
    expect(component.moreMenuOpen).toBe(false);
    component.toggleMoreMenu();
    expect(component.moreMenuOpen).toBe(true);
    component.toggleMoreMenu();
    expect(component.moreMenuOpen).toBe(false);
  });

  it('should render sidebar groups and workspace items', () => {
    expect(component.sidebarGroups().length).toBeGreaterThan(0);
    expect(component.workspaceModules().length).toBeGreaterThan(0);
  });
});
