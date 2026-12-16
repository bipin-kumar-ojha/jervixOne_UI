import { Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sidebar } from '../sidebar/sidebar';
import { Header } from '../../../../shared/header/header';
import { ModuleService } from '../../../../core/services/module.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [Header, RouterOutlet, Sidebar],
  templateUrl: './layout.html',
  styleUrl: './layout.scss',
})
export class Layout implements OnInit {
  private moduleService = inject(ModuleService);
  readonly isMobileMenuOpen = signal(false);

  ngOnInit(): void {
    this.moduleService.loadModules().subscribe();
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((isOpen) => !isOpen);
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeMobileMenu();
  }
}
