import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Header } from './header';
import { AuthService } from '../../core/services/auth.service';
import { ModuleService } from '../../core/services/module.service';

describe('Header', () => {
  let component: Header;
  let fixture: ComponentFixture<Header>;
  let authServiceMock: any;
  let moduleServiceMock: any;

  beforeEach(async () => {
    authServiceMock = {
      getUser: vi.fn().mockReturnValue({ name: 'Admin User', email: 'admin@jervix.com' }),
      logout: vi.fn(),
    };

    moduleServiceMock = {
      settingsModules: vi.fn().mockReturnValue([]),
      resolveAppRoute: vi.fn().mockImplementation((item: any) => `/app${item.route || ''}`),
    };

    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        { provide: ModuleService, useValue: moduleServiceMock },
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Header);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create Header component', () => {
    expect(component).toBeTruthy();
  });

  it('should toggle profile menu', () => {
    expect(component.profileMenuOpen()).toBe(false);
    component.toggleProfileMenu();
    expect(component.profileMenuOpen()).toBe(true);
  });
});
