import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Register } from './register';
import { AuthService } from '../../../../core/services/auth.service';
import { ApiService } from '../../../../core/services/api.service';

describe('Register', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;
  let authMock: {
    registerOrganization: ReturnType<typeof vi.fn>;
    isLoggedIn: ReturnType<typeof vi.fn>;
  };
  let router: Router;

  beforeEach(async () => {
    authMock = {
      registerOrganization: vi.fn().mockReturnValue(of({ success: true })),
      isLoggedIn: vi.fn().mockReturnValue(false),
    };
    const apiMock = {
      post: vi.fn().mockReturnValue(of({ success: true })),
    };

    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authMock },
        { provide: ApiService, useValue: apiMock },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the JervixOne brand logos and mobile number field', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const showcaseLogo = compiled.querySelector('.auth-page__logo') as HTMLImageElement;
    const mobileLogo = compiled.querySelector('.auth-page__mobile-logo') as HTMLImageElement;
    const mobileInput = compiled.querySelector('#adminMobile') as HTMLInputElement;

    expect(showcaseLogo?.getAttribute('src')).toBe('/images/logo/white-logo.png');
    expect(showcaseLogo?.getAttribute('alt')).toBe('JervixOne');
    expect(mobileLogo?.getAttribute('src')).toBe('/images/logo/jervixOne-logo.png');
    expect(mobileLogo?.getAttribute('alt')).toBe('JervixOne');
    expect(mobileInput).toBeTruthy();
    expect(mobileInput.type).toBe('tel');
  });

  it('should validate mobile number and password mismatch and prevent invalid submission', () => {
    component.form.setValue({
      orgName: 'Acme Corp',
      adminName: 'Jane Doe',
      adminEmail: 'jane@acme.com',
      adminMobile: 'abc',
      password: 'password123',
      confirmPassword: 'different123',
    });

    expect(component.form.get('adminMobile')?.hasError('invalidMobile')).toBe(true);
    expect(component.form.hasError('passwordMismatch')).toBe(true);

    component.onSubmit();
    expect(authMock.registerOrganization).not.toHaveBeenCalled();
  });

  it('should submit valid registration with adminMobile in payload and navigate to /auth/onboarding', () => {
    component.form.setValue({
      orgName: 'Acme Corp',
      adminName: 'Jane Doe',
      adminEmail: 'jane@acme.com',
      adminMobile: ' +91 9876543210 ',
      password: 'password123',
      confirmPassword: 'password123',
    });

    component.onSubmit();

    expect(authMock.registerOrganization).toHaveBeenCalledWith({
      orgName: 'Acme Corp',
      adminName: 'Jane Doe',
      adminEmail: 'jane@acme.com',
      adminMobile: '+91 9876543210',
      adminPassword: 'password123',
    });
    expect(component.isLoading).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/auth/onboarding']);
  });

  it('should display error message on registration failure', () => {
    authMock.registerOrganization.mockReturnValueOnce(
      throwError(() => ({ error: { message: 'Organization already exists' } }))
    );

    component.form.setValue({
      orgName: 'Acme Corp',
      adminName: 'Jane Doe',
      adminEmail: 'jane@acme.com',
      adminMobile: '+91 9876543210',
      password: 'password123',
      confirmPassword: 'password123',
    });

    component.onSubmit();

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe('Organization already exists');
  });
});
