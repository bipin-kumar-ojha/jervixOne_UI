import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Layout } from './layout';
import { ApiService } from '../../../../core/services/api.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ModuleService } from '../../../../core/services/module.service';

describe('Layout', () => {
  let component: Layout;
  let fixture: ComponentFixture<Layout>;

  beforeEach(async () => {
    const apiMock = {
      get: vi.fn().mockReturnValue(of({ success: true, data: [] })),
    };
    const authMock = {
      getUser: vi.fn().mockReturnValue({ name: 'Admin', email: 'admin@jervix.com' }),
      logout: vi.fn(),
      getToken: vi.fn().mockReturnValue('mock_token'),
      isLoggedIn: vi.fn().mockReturnValue(true),
    };

    await TestBed.configureTestingModule({
      imports: [Layout],
      providers: [
        provideRouter([]),
        ModuleService,
        { provide: ApiService, useValue: apiMock },
        { provide: AuthService, useValue: authMock },
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Layout);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should toggle mobile menu', () => {
    expect(component.isMobileMenuOpen()).toBe(false);
    component.toggleMobileMenu();
    expect(component.isMobileMenuOpen()).toBe(true);
    component.closeMobileMenu();
    expect(component.isMobileMenuOpen()).toBe(false);
  });
});
