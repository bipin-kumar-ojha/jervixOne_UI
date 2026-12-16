import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Login } from './login';
import { AuthService } from '../../../../core/services/auth.service';
import { ApiService } from '../../../../core/services/api.service';
import { ModuleService } from '../../../../core/services/module.service';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let authMock: { login: ReturnType<typeof vi.fn>; isLoggedIn: ReturnType<typeof vi.fn> };
  let router: Router;

  beforeEach(async () => {
    authMock = {
      login: vi.fn().mockReturnValue(
        of({
          success: true,
          accessToken: 'mock_token',
          user: {
            organization: { subscriptionStatus: 'active' },
          },
        })
      ),
      isLoggedIn: vi.fn().mockReturnValue(true),
    };
    const apiMock = {
      get: vi.fn().mockReturnValue(of({ success: true, data: [] })),
      post: vi.fn().mockReturnValue(of({ success: true })),
    };

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        ModuleService,
        { provide: AuthService, useValue: authMock },
        { provide: ApiService, useValue: apiMock },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the JervixOne brand logos', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const showcaseLogo = compiled.querySelector('.auth-page__logo') as HTMLImageElement;
    const mobileLogo = compiled.querySelector('.auth-page__mobile-logo') as HTMLImageElement;

    expect(showcaseLogo?.getAttribute('src')).toBe('/images/logo/white-logo.png');
    expect(showcaseLogo?.getAttribute('alt')).toBe('JervixOne');
    expect(mobileLogo?.getAttribute('src')).toBe('/images/logo/jervixOne-logo.png');
    expect(mobileLogo?.getAttribute('alt')).toBe('JervixOne');
  });

  it('should not render forgot password option', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).not.toContain('Forgot Password');
  });

  it('should keep submit disabled while form is invalid and validate fields', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const submitBtn = compiled.querySelector('button[type="submit"]') as HTMLButtonElement;

    expect(component.loginForm.invalid).toBe(true);
    expect(submitBtn.disabled).toBe(true);

    component.loginForm.patchValue({ email: 'not-an-email', password: '' });
    fixture.detectChanges();
    expect(component.loginForm.invalid).toBe(true);
    expect(submitBtn.disabled).toBe(true);

    component.loginForm.patchValue({ email: 'admin@company.com', password: 'secret' });
    fixture.detectChanges();
    expect(component.loginForm.valid).toBe(true);
    expect(submitBtn.disabled).toBe(false);
  });

  it('should toggle password visibility when toggle button is clicked', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const passwordInput = compiled.querySelector('#login-password') as HTMLInputElement;
    const toggleBtn = compiled.querySelector('.auth-page__toggle') as HTMLButtonElement;

    expect(passwordInput.type).toBe('password');

    toggleBtn.click();
    fixture.detectChanges();
    expect(passwordInput.type).toBe('text');

    toggleBtn.click();
    fixture.detectChanges();
    expect(passwordInput.type).toBe('password');
  });

  it('should navigate to /app/home for active organization on login', () => {
    component.loginForm.setValue({
      email: 'user@company.com',
      password: 'password123',
      remember: true,
    });

    component.onSubmit();

    expect(authMock.login).toHaveBeenCalledWith('user@company.com', 'password123');
    expect(component.loading).toBe(false);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/app/home');
  });

  it('should navigate to /auth/activate when organization subscriptionStatus is inactive', () => {
    authMock.login.mockReturnValueOnce(
      of({
        success: true,
        accessToken: 'mock_token',
        user: {
          organization: { subscriptionStatus: 'inactive' },
        },
      })
    );

    component.loginForm.setValue({
      email: 'user@company.com',
      password: 'password123',
      remember: false,
    });

    component.onSubmit();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/auth/activate');
  });

  it('should show appropriate error messages for 401, 423, and generic errors', () => {
    component.loginForm.setValue({
      email: 'user@company.com',
      password: 'wrong',
      remember: false,
    });

    authMock.login.mockReturnValueOnce(throwError(() => ({ status: 401 })));
    component.onSubmit();
    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe('Invalid email or password');

    authMock.login.mockReturnValueOnce(throwError(() => ({ status: 423 })));
    component.onSubmit();
    expect(component.errorMessage).toBe('Account locked. Please try again later.');

    authMock.login.mockReturnValueOnce(throwError(() => ({ status: 500 })));
    component.onSubmit();
    expect(component.errorMessage).toBe('Unable to login. Please try again.');
  });
});
