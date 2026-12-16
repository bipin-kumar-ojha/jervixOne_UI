import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
  AbstractControl,
  ValidationErrors
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';

function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const pw = group.get('password')?.value;
  const cpw = group.get('confirmPassword')?.value;
  return pw === cpw ? null : { passwordMismatch: true };
}

function mobileNumberValidator(control: AbstractControl): ValidationErrors | null {
  const raw = String(control.value ?? '').trim();
  if (!raw) return null;
  if (!/^\+?[0-9\s\-()]+$/.test(raw)) {
    return { invalidMobile: true };
  }
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15 ? null : { invalidMobile: true };
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './register.html',
  styleUrl: './register.scss'
})
export class Register {

  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  form: FormGroup = this.fb.group(
    {
      orgName:         ['', [Validators.required, Validators.minLength(2)]],
      adminName:       ['', [Validators.required, Validators.minLength(2)]],
      adminEmail:      ['', [Validators.required, Validators.email]],
      adminMobile:     ['', [Validators.required, mobileNumberValidator]],
      password:        ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordMatchValidator }
  );

  showPassword        = false;
  showConfirmPassword = false;
  isLoading           = false;
  successMessage      = '';
  errorMessage        = '';

  // Shorthand: use f['fieldName'] in template
  get f() { return this.form.controls; }

  hasError(field: string, error: string): boolean {
    const c = this.f[field];
    return !!(c?.hasError(error) && c?.touched);
  }

  onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.isLoading    = true;
    this.errorMessage = '';
    this.successMessage = '';

    const { orgName, adminName, adminEmail, adminMobile, password } = this.form.value;
    const normalizedMobile = (adminMobile || '').trim();

    this.authService.registerOrganization({
      orgName,
      adminName,
      adminEmail,
      adminMobile: normalizedMobile,
      adminPassword: password
    }).subscribe({
      next: (res) => {
        this.isLoading = false;
          sessionStorage.setItem('org_name',   orgName);
          sessionStorage.setItem('admin_name', adminName);
          sessionStorage.setItem('activation_email', adminEmail);
          sessionStorage.setItem('admin_mobile', normalizedMobile);

          this.router.navigate(['/auth/onboarding']);
      },
      error: (err) => {
        this.isLoading    = false;
        this.errorMessage = err.error?.message || 'Registration failed. Please try again.';
      }
    });
  }
}