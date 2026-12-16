import { Component, computed, signal, inject, ChangeDetectionStrategy, EventEmitter, Input, Output, OnInit, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ModuleService } from '../../core/services/module.service';
import { AppModuleItem } from '../../core/models/module.model';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './header.html',
  styleUrl: './header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Header implements OnInit {
  @Input() mobileMenuOpen = false;
  @Output() menuToggle = new EventEmitter<void>();

  private authService = inject(AuthService);
  private moduleService = inject(ModuleService);
  private router = inject(Router);

  orgName: any = '';
  readonly user = signal<{ name?: string; email?: string } | null>(null);
  readonly profileMenuOpen = signal(false);

  readonly settingsModules = this.moduleService.settingsModules;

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
    this.orgName = localStorage.getItem('org_name') || '';
  }

  readonly username = computed(() => this.user()?.name || this.user()?.email || 'User');

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.header__profile')) {
      this.profileMenuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapePress(): void {
    this.profileMenuOpen.set(false);
  }

  openProfile(): void {
    this.profileMenuOpen.set(false);
    this.router.navigate(['/app/organizations/user-profile']);
  }

  resolveRoute(item: AppModuleItem): string {
    return this.moduleService.resolveAppRoute(item);
  }

  navigateTo(route: string): void {
    this.profileMenuOpen.set(false);
    this.router.navigateByUrl(route);
  }

  logout(): void {
    this.profileMenuOpen.set(false);
    this.authService.logout();
    this.router.navigate(['/auth/login']);
  }

  toggleProfileMenu(): void {
    this.profileMenuOpen.update((isOpen) => !isOpen);
  }
}
