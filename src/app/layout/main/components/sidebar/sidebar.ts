import { Component, EventEmitter, OnInit, inject, Output, Input } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ModuleService } from '../../../../core/services/module.service';
import { AppModuleItem, SidebarModule } from '../../../../core/models/module.model';
import { IconComponent } from '../../../../shared/components/icon.component';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, IconComponent],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar implements OnInit {
  @Input() isCollapsed = false;
  @Output() itemSelected = new EventEmitter<void>();

  readonly moduleService = inject(ModuleService);
  private router = inject(Router);

  moreMenuOpen = false;

  readonly sidebarGroups = this.moduleService.sidebarGroupedByCategory;
  readonly workspaceModules = this.moduleService.workspaceModules;
  readonly settingsModules = this.moduleService.settingsModules;
  readonly loading = this.moduleService.loading;

  ngOnInit(): void {
    this.moduleService.loadModules().subscribe();
  }

  toggleMoreMenu(): void {
    this.moreMenuOpen = !this.moreMenuOpen;
  }

  resolveRoute(item: AppModuleItem | SidebarModule | string): string {
    return this.moduleService.resolveAppRoute(item);
  }

  navigateTo(route: string, event?: Event): void {
    event?.preventDefault();
    this.moreMenuOpen = false;
    this.router.navigateByUrl(route).then(() => this.itemSelected.emit());
  }
}
