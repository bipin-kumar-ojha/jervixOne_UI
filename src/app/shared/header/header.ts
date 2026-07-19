import { Component, computed, signal, inject, ChangeDetectionStrategy, EventEmitter, Input, Output } from '@angular/core';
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
  @Input() mobileMenuOpen = false;
  @Output() menuToggle = new EventEmitter<void>();
  private authService = inject(AuthService);
  private router = inject(Router);
  orgName:any = '';
  readonly user = signal<{ name?: string; email?: string } | null>(null);
  readonly profileMenuOpen = signal(false);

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
    this.profileMenuOpen.set(false);
    this.router.navigate(['/app/organizations/user-profile']);
  }

  logout() {
    this.profileMenuOpen.set(false);
    this.authService.logout();
    this.router.navigate(['/auth/login']);
  }

  toggleProfileMenu(): void {
    this.profileMenuOpen.update((isOpen) => !isOpen);
  }
}
