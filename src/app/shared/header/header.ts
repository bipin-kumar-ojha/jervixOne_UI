import { Component, computed, signal, inject, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './header.html',
  styleUrl: './header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Header {
  private authService = inject(AuthService);
  private router = inject(Router);
  orgName:any = '';
  readonly user = signal<{ name?: string; email?: string } | null>(null);

  constructor() {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        this.user.set(JSON.parse(userStr));
      } catch {
        this.user.set(null);
      }
    }
    
  }


   ngOnInit(): void {
    const user = this.authService.getUser();
    this.orgName   = localStorage.getItem('org_name')  || '';
  }

  readonly username = computed(() => this.user()?.name || this.user()?.email || 'User');

  openProfile() {
    this.router.navigate(['/app/organizations/user-profile']);
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/auth/login']);
  }
}
