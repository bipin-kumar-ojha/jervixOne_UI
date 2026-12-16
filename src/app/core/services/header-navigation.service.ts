import { Injectable, inject, signal, computed } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter, tap, catchError, of, Observable, map } from 'rxjs';
import { ApiService } from './api.service';
import { ModuleService } from './module.service';
import { NavCategory, NavModule, NavigationTree, NavigationApiResponse } from '../models/navigation.models';

@Injectable({
  providedIn: 'root',
})
export class HeaderNavigationService {
  private api = inject(ApiService);
  private router = inject(Router);
  private moduleService = inject(ModuleService);

  // Reactive State Signals
  readonly categories = signal<NavCategory[]>([]);
  readonly standaloneModules = signal<NavModule[]>([]);
  readonly loading = signal<boolean>(false);
  readonly loaded = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly currentUrl = signal<string>(this.router.url);

  // Active Category detection computed signal
  readonly activeCategoryId = computed<string | null>(() => {
    const url = this.currentUrl().split('?')[0].split('#')[0].replace(/\/+$/, '');
    const allCats = this.categories();

    for (const cat of allCats) {
      if (
        cat.modules?.some((m) => {
          const resolved = this.resolveAppRoute(m.route);
          return (
            url === resolved ||
            url.startsWith(resolved + '/') ||
            Boolean(m.route && (url === m.route || url.startsWith(m.route + '/')))
          );
        })
      ) {
        return cat._id;
      }
    }
    return null;
  });

  constructor() {
    // Listen to router navigation to update active state
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.currentUrl.set(event.urlAfterRedirects || event.url);
      });
  }

  private hasAuthToken(): boolean {
    return !!(
      localStorage.getItem('access_token') ||
      localStorage.getItem('accessToken') ||
      localStorage.getItem('token') ||
      localStorage.getItem('jwt')
    );
  }

  /**
   * Fetch tenant dynamic navigation hierarchy from GET /api/v1/customer/navigation
   * Falls back gracefully if backend endpoint is in transition.
   */
  fetchNavigation(force = false): Observable<NavigationTree | null> {
    if (!this.hasAuthToken()) {
      return of(null);
    }

    if (!force && this.loaded() && (this.categories().length > 0 || this.standaloneModules().length > 0)) {
      return of({
        categories: this.categories(),
        standaloneModules: this.standaloneModules(),
      });
    }

    this.loading.set(true);
    this.error.set(null);

    return this.api.get<NavigationApiResponse>('customer/navigation').pipe(
      map((res) => res?.data),
      tap((data) => {
        if (data) {
          const cats = Array.isArray(data.categories) ? data.categories : [];
          const standalones = Array.isArray(data.standaloneModules) ? data.standaloneModules : [];
          this.categories.set(cats.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)));
          this.standaloneModules.set(standalones.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)));
          this.loaded.set(true);
        }
        this.loading.set(false);
      }),
      catchError((err) => {
        // Fallback: derive categories and standalones from ModuleService if customer/navigation is not yet active on backend
        this.deriveFromModuleService();
        this.error.set(err?.error?.message || null);
        this.loading.set(false);
        this.loaded.set(true);
        return of({
          categories: this.categories(),
          standaloneModules: this.standaloneModules(),
        });
      })
    );
  }

  /**
   * Fallback method to build navigation tree from ModuleService if dedicated endpoint is pending
   */
  private deriveFromModuleService(): void {
    const modules = this.moduleService.modules();
    if (!modules.length) return;

    const standalones: NavModule[] = [];
    const catMap = new Map<string, NavModule[]>();

    for (const mod of modules) {
      if (mod.isCore && (mod.moduleCode === 'DASHBOARD' || !mod.category)) {
        standalones.push({
          _id: mod['_id'] || mod.moduleCode,
          name: mod.name,
          moduleCode: mod.moduleCode,
          route: mod.route,
          icon: mod.icon,
          isCore: mod.isCore,
          isPremium: mod.isPremium,
          displayOrder: mod.displayOrder ?? 0,
          badge: mod['badge'] || (mod.isPremium ? 'Pro' : null),
        });
      } else {
        const catName = mod.category || 'General';
        if (!catMap.has(catName)) {
          catMap.set(catName, []);
        }
        catMap.get(catName)!.push({
          _id: mod['_id'] || mod.moduleCode,
          name: mod.name,
          moduleCode: mod.moduleCode,
          route: mod.route,
          description: mod.description,
          icon: mod.icon,
          isCore: mod.isCore,
          isPremium: mod.isPremium,
          displayOrder: mod.displayOrder ?? 0,
          badge: mod['badge'] || (mod.isPremium ? 'Pro' : null),
        });
      }
    }

    const categories: NavCategory[] = [];
    let orderIndex = 0;
    for (const [categoryName, catModules] of catMap.entries()) {
      categories.push({
        _id: `cat_${categoryName.toLowerCase().replace(/\s+/g, '_')}`,
        name: categoryName,
        categoryKey: categoryName.toUpperCase().replace(/\s+/g, '_'),
        icon: catModules[0]?.icon || 'folder',
        placement: 'sidebar',
        displayOrder: orderIndex++,
        modules: catModules.sort((a, b) => a.displayOrder - b.displayOrder),
      });
    }

    this.categories.set(categories.sort((a, b) => a.displayOrder - b.displayOrder));
    this.standaloneModules.set(standalones.sort((a, b) => a.displayOrder - b.displayOrder));
  }

  isCategoryActive(categoryId: string): boolean {
    return this.activeCategoryId() === categoryId;
  }

  isModuleActive(route: string): boolean {
    const current = this.currentUrl().split('?')[0].split('#')[0].replace(/\/+$/, '');
    const resolved = this.resolveAppRoute(route);
    return (
      current === resolved ||
      current.startsWith(resolved + '/') ||
      Boolean(route && (current === route || current.startsWith(route + '/')))
    );
  }

  resolveAppRoute(route: string): string {
    return this.moduleService.resolveAppRoute(route);
  }

  clearNavigation(): void {
    this.categories.set([]);
    this.standaloneModules.set([]);
    this.loaded.set(false);
    this.loading.set(false);
    this.error.set(null);
  }
}
