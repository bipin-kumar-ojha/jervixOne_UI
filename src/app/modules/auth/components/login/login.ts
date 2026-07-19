import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrls: ['./login.scss'],
})
export class Login {

  loginForm: FormGroup;
  loading = false;
  errorMessage: string | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
      remember: [false]
    });
  }

  onSubmit(): void {
  if (this.loginForm.invalid) return;

  this.loading = true;
  this.errorMessage = null;

  const { email, password } = this.loginForm.value;

  this.authService.login(email, password).subscribe({
    next: (res) => {
      this.loading = false;

      // ✅ UPDATED: read org status directly from login response
      const status = res.user?.organization?.subscriptionStatus;

      if (status === 'inactive') {
        this.router.navigate(['/auth/activate']);
      } else {
        this.router.navigate(['/app']);
      }
    },
    error: (err) => {
      this.loading = false;
      if (err.status === 401) {
        this.errorMessage = 'Invalid email or password';
      } else if (err.status === 423) {
        this.errorMessage = 'Account locked. Please try again later.';
      } else {
        this.errorMessage = 'Unable to login. Please try again.';
      }
    }
  });
}
}
