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

    const { orgName, adminName, adminEmail, password } = this.form.value;

    this.authService.registerOrganization({
      orgName,
      adminName,
      adminEmail,
      adminPassword: password
    }).subscribe({
      next: (res) => {
        this.isLoading = false;
         sessionStorage.setItem('org_name',   orgName);
          sessionStorage.setItem('admin_name', adminName);
          sessionStorage.setItem('activation_email', adminEmail);

          this.router.navigate(['/auth/onboarding']);
      },
      error: (err) => {
        this.isLoading    = false;
        this.errorMessage = err.error?.message || 'Registration failed. Please try again.';
      }
    });
  }
}