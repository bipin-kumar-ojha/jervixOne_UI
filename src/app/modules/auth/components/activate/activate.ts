import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  Validators
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-activate',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './activate.html',
  styleUrl: './activate.scss'
})
export class Activate  {

  private fb          = inject(FormBuilder);
  private authService = inject(AuthService);
  private router      = inject(Router);

  form = this.fb.group({
    code: ['', [Validators.required, Validators.minLength(9)]]
  });

  isLoading      = false;
  successMessage = '';
  errorMessage   = '';


  onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.isLoading    = true;
    this.errorMessage = '';

    this.authService.activateOrganization({
      code: this.form.value.code!
    }).subscribe({
      next: () => {
        this.isLoading = false;
        sessionStorage.removeItem('activation_code');
        sessionStorage.removeItem('activation_email');
        this.successMessage = 'Organization activated! Redirecting to login...';

        setTimeout(() => {
          this.router.navigate(['/auth/login']);
        }, 2000);
      },
      error: (err) => {
        this.isLoading    = false;
        this.errorMessage = err.error?.message || 'Activation failed. Please try again.';
      }
    });
  }
}