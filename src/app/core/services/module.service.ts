import { Injectable, computed, inject, signal } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { Observable, of, tap, catchError, finalize, shareReplay, map, filter } from 'rxjs';
import { ApiService } from './api.service';
import {
  AppModuleItem,
  ModuleCategoryGroup,
  ModulesResponse,
  SidebarCategory,
  SidebarModule,
  NavigationData,
} from '../models/module.model';

@Injectable({
  providedIn: 'root',
})
export class ModuleService {
  private api = inject(ApiService);
  private router = inject(Router);

  // Core State Signals
  readonly modules = signal<AppModuleItem[]>([]);
  readonly standaloneModules = signal<SidebarModule[]>([]);
  readonly categories = signal<SidebarCategory[]>([]);
  readonly workspaceModules = signal<SidebarModule[]>([]);
  readonly loading = signal<boolean>(false);
  readonly loaded = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly currentUrl = signal<string>(this.router.url);

  // Set of expanded category IDs in the sidebar
  readonly expandedCategoryIds = signal<Set<string>>(new Set<string>());

  private inFlight$?: Observable<AppModuleItem[]>;

  // Code aliases / variations map between frontend expected codes and backend variations
  private readonly codeAliases: Record<string, string[]> = {
    DEPARTMENTS: ['DEPARTMENTS', 'DEPARTMENTSD', 'DEPARTMENT'],
    DEPARTMENTSD: ['DEPARTMENTS', 'DEPARTMENTSD', 'DEPARTMENT'],
    DEPARTMENT: ['DEPARTMENTS', 'DEPARTMENTSD', 'DEPARTMENT'],
    EMPLOYEES: ['EMPLOYEES', 'EMPLOYEE'],
    DESIGNATIONS: ['DESIGNATIONS', 'DESIGNATION'],
    TEAMS: ['TEAMS', 'TEAM'],
    TASKS: ['TASKS', 'TASK', 'TASK_ASSIGNMENT', 'TASK_ASSIGNMENTS', 'TASK_MANAGEMENT'],
    TASK_ASSIGNMENT: ['TASKS', 'TASK', 'TASK_ASSIGNMENT', 'TASK_ASSIGNMENTS', 'TASK_MANAGEMENT'],
    TASK_ASSIGNMENTS: ['TASKS', 'TASK', 'TASK_ASSIGNMENT', 'TASK_ASSIGNMENTS', 'TASK_MANAGEMENT'],
    TASK_MANAGEMENT: ['TASKS', 'TASK', 'TASK_ASSIGNMENT', 'TASK_ASSIGNMENTS', 'TASK_MANAGEMENT'],
    PROJECTS: ['PROJECTS', 'PROJECT'],
    REPORTS: ['REPORTS', 'REPORT', 'TIMESHEETS', 'TIMESHEET'],
    TIMESHEETS: ['REPORTS', 'REPORT', 'TIMESHEETS', 'TIMESHEET'],
    ACTIVITY: ['ACTIVITY', 'ACTIVITIES'],
    ATTENDANCE: ['ATTENDANCE', 'SHIFTS', 'SHIFT'],
    LEAVE_MANAGEMENT: ['LEAVE_MANAGEMENT', 'LEAVES', 'LEAVE'],
    LEAVES: ['LEAVE_MANAGEMENT', 'LEAVES', 'LEAVE'],
    LEAVE: ['LEAVE_MANAGEMENT', 'LEAVES', 'LEAVE'],
    SUPPORT_TICKETS: ['SUPPORT_TICKETS', 'SUPPORT_TICKET', 'SUPPORT'],
    SUPPORT: ['SUPPORT_TICKETS', 'SUPPORT_TICKET', 'SUPPORT'],
    ANNOUNCEMENTS: ['ANNOUNCEMENTS', 'ANNOUNCEMENT'],
    ANNOUNCEMENT: ['ANNOUNCEMENTS', 'ANNOUNCEMENT'],
    DOWNLOADS: ['DOWNLOADS', 'DOWNLOAD'],
    HOLIDAY_CALENDAR: ['HOLIDAY_CALENDAR', 'HOLIDAYS', 'HOLIDAY'],
    HOLIDAYS: ['HOLIDAY_CALENDAR', 'HOLIDAYS', 'HOLIDAY'],
    HR_HANDBOOK: ['HR_HANDBOOK', 'HANDBOOK'],
    KNOWLEDGE_BASE: ['KNOWLEDGE_BASE', 'KB'],
    COMPANY_PROFILE: ['COMPANY_PROFILE', 'ORGANIZATION_PROFILE', 'PROFILE_COMPANY'],
    PROFILE: ['PROFILE', 'USER_PROFILE', 'USERPROFILE'],
    USER_PROFILE: ['PROFILE', 'USER_PROFILE', 'USERPROFILE'],
    ROLES: ['ROLES', 'ROLE'],
    USERS: ['USERS', 'USER'],
    AUDIT_LOGS: ['AUDIT_LOGS', 'AUDIT_LOG', 'AUDIT'],
    SYSTEM_SETTINGS: ['SYSTEM_SETTINGS', 'SETTINGS', 'SETTING'],
    SETTINGS: ['SYSTEM_SETTINGS', 'SETTINGS', 'SETTING'],
    SUBSCRIPTION: ['SUBSCRIPTION', 'BILLING_AND_SUBSCRIPTIONS', 'BILLING', 'INVOICE', 'INVOICES'],
    BILLING_AND_SUBSCRIPTIONS: ['SUBSCRIPTION', 'BILLING_AND_SUBSCRIPTIONS', 'BILLING', 'INVOICE', 'INVOICES'],
    BILLING: ['SUBSCRIPTION', 'BILLING_AND_SUBSCRIPTIONS', 'BILLING', 'INVOICE', 'INVOICES'],
    INVOICE: ['SUBSCRIPTION', 'BILLING_AND_SUBSCRIPTIONS', 'BILLING', 'INVOICE', 'INVOICES'],
    INVOICES: ['SUBSCRIPTION', 'BILLING_AND_SUBSCRIPTIONS', 'BILLING', 'INVOICE', 'INVOICES'],
    PAYROLL: ['PAYROLL', 'PAYSLIP', 'PAYSLIPS', 'SALARY_COMPONENTS', 'SALARY_TEMPLATES'],
    PAYSLIP: ['PAYROLL', 'PAYSLIP', 'PAYSLIPS'],
    SALARY_COMPONENTS: ['SALARY_COMPONENTS', 'SALARY_COMPONENT', 'PAYROLL'],
    SALARY_TEMPLATES: ['SALARY_TEMPLATES', 'SALARY_TEMPLATE', 'PAYROLL'],
  };

  // Route alias mapping between backend module route representations and UI app routes
  private readonly routeAliases: Record<string, string> = {
    '/dashboard': '/app/home',
    '/home': '/app/home',
    '/employees': '/app/organizations/employees',
    '/departments': '/app/organizations/departments',
    '/organizations/departments': '/app/organizations/departments',
    '/designations': '/app/organizations/designations',
    '/organizations/designations': '/app/organizations/designations',
    '/teams': '/app/organizations/teams',
    '/organizations/teams': '/app/organizations/teams',
    '/reporting': '/app/organizations/reporting',
    '/invitations': '/app/organizations/invitations',
    '/holiday-calendar': '/app/organizations/holiday-calendar',
    '/organizations/holiday-calendar': '/app/organizations/holiday-calendar',
    '/holidays': '/app/organizations/holiday-calendar',
    '/payslip': '/app/organizations/payslip',
    '/payslips': '/app/payroll',
    '/payroll': '/app/payroll',
    '/salary-components': '/app/payroll/salary-components',
    '/salary-templates': '/app/payroll/salary-templates',
    '/salary-template': '/app/payroll/salary-templates',
    '/hr-handbook': '/app/organizations/hr-handbook',
    '/organizations/hr-handbook': '/app/organizations/hr-handbook',
    '/handbook': '/app/organizations/hr-handbook',
    '/support': '/app/organizations/support-tickets',
    '/support-tickets': '/app/organizations/support-tickets',
    '/organizations/support-tickets': '/app/organizations/support-tickets',
    '/knowledge-base': '/app/organizations/knowledge-base',
    '/organizations/knowledge-base': '/app/organizations/knowledge-base',
    '/announcements': '/app/organizations/announcements',
    '/announcement': '/app/organizations/announcements',
    '/organizations/announcements': '/app/organizations/announcements',
    '/downloads': '/app/organizations/downloads',
    '/organizations/downloads': '/app/organizations/downloads',
    '/organizations/user-profile': '/app/organizations/user-profile',
    '/projects': '/app/operations/projects',
    '/operations/projects': '/app/operations/projects',
    '/operations/projects/projects-list': '/app/operations/projects',
    '/tasks': '/app/operations/task-assignments',
    '/task-assignments': '/app/operations/task-assignments',
    '/task-assignment': '/app/operations/task-assignments',
    '/operations/task-assignments': '/app/operations/task-assignments',
    '/task-management': '/app/operations/task-management',
    '/timesheets': '/app/operations/reports',
    '/reports': '/app/operations/reports',
    '/operations/reports': '/app/operations/reports',
    '/activity': '/app/operations/activity',
    '/operations/activity': '/app/operations/activity',
    '/attendance': '/app/attendance',
    '/leaves': '/app/leaves',
    '/leaves/dashboard': '/app/leaves',
    '/leave': '/app/leaves',
    '/shifts': '/app/attendance',
    '/users': '/app/users',
    '/roles': '/app/roles',
    '/audit-logs': '/app/audit-logs',
    '/company-profile': '/app/administration/company-profile',
    '/administration/company-profile': '/app/administration/company-profile',
    '/settings': '/app/administration/system-settings',
    '/system-settings': '/app/administration/system-settings',
    '/administration/system-settings': '/app/administration/system-settings',
    '/social-hub': '/app/social-hub',
    '/subscription': '/app/subscription',
    '/invoice': '/app/subscription/invoices',
    '/invoices': '/app/subscription/invoices',
    '/billing': '/app/subscription/invoices',
  };

  // Module code to potential matching paths
  private readonly moduleCodePaths: Record<string, string[]> = {
    DASHBOARD: ['/app/home', '/app/dashboard', '/dashboard', '/home'],
    EMPLOYEES: ['/app/organizations/employees', '/app/employees', '/employees'],
    DEPARTMENTS: ['/app/organizations/departments', '/app/departments', '/departments', '/organizations/departments'],
    DEPARTMENTSD: ['/app/organizations/departments', '/app/departments', '/departments', '/organizations/departments'],
    DESIGNATIONS: ['/app/organizations/designations', '/app/designations', '/designations', '/organizations/designations'],
    TEAMS: ['/app/organizations/teams', '/app/teams', '/teams', '/organizations/teams'],
    REPORTING: ['/app/organizations/reporting', '/app/reporting', '/reporting'],
    INVITATIONS: ['/app/organizations/invitations', '/app/invitations', '/invitations'],
    PROFILE: ['/app/organizations/user-profile', '/app/user-profile', '/user-profile', '/profile', '/organizations/user-profile'],
    HOLIDAY_CALENDAR: ['/app/organizations/holiday-calendar', '/app/holiday-calendar', '/holiday-calendar', '/organizations/holiday-calendar'],
    HOLIDAYS: ['/app/organizations/holiday-calendar', '/app/holiday-calendar', '/holiday-calendar', '/organizations/holiday-calendar'],
    PAYSLIP: ['/app/organizations/payslip', '/app/payslip', '/payslip', '/app/payroll', '/payroll'],
    PAYROLL: ['/app/payroll', '/payroll', '/app/organizations/payslip', '/app/payslip', '/payslip'],
    SALARY_COMPONENTS: ['/app/payroll/salary-components', '/app/salary-components', '/salary-components'],
    SALARY_TEMPLATES: ['/app/payroll/salary-templates', '/app/salary-templates', '/salary-templates', '/app/salary-template'],
    HR_HANDBOOK: ['/app/organizations/hr-handbook', '/app/hr-handbook', '/hr-handbook', '/handbook', '/organizations/hr-handbook'],
    SUPPORT: ['/app/organizations/support-tickets', '/app/support-tickets', '/app/support', '/support', '/organizations/support-tickets'],
    SUPPORT_TICKETS: ['/app/organizations/support-tickets', '/app/support-tickets', '/app/support', '/support', '/organizations/support-tickets'],
    KNOWLEDGE_BASE: ['/app/organizations/knowledge-base', '/app/knowledge-base', '/knowledge-base', '/organizations/knowledge-base'],
    ANNOUNCEMENT: ['/app/organizations/announcements', '/app/announcements', '/announcements', '/announcement', '/organizations/announcements'],
    ANNOUNCEMENTS: ['/app/organizations/announcements', '/app/announcements', '/announcements', '/organizations/announcements'],
    DOWNLOADS: ['/app/organizations/downloads', '/app/downloads', '/downloads', '/organizations/downloads'],
    PROJECTS: ['/app/operations/projects', '/app/operations/projects/projects-list', '/app/projects', '/projects', '/operations/projects'],
    TASKS: ['/app/operations/task-assignments', '/app/operations/task-management', '/app/tasks', '/tasks', '/operations/task-assignments'],
    TASK_ASSIGNMENT: ['/app/operations/task-assignments', '/app/operations/task-management', '/app/tasks', '/tasks', '/operations/task-assignments'],
    TASK_ASSIGNMENTS: ['/app/operations/task-assignments', '/app/operations/task-management', '/app/tasks', '/tasks', '/operations/task-assignments'],
    TASK_MANAGEMENT: ['/app/operations/task-assignments', '/app/operations/task-management', '/app/tasks', '/tasks'],
    TIMESHEETS: ['/app/operations/reports', '/app/timesheets', '/timesheets'],
    REPORTS: ['/app/operations/reports', '/app/reports', '/reports', '/operations/reports'],
    ACTIVITY: ['/app/operations/activity', '/app/activity', '/activity', '/operations/activity'],
    ATTENDANCE: ['/app/attendance', '/attendance', '/app/shifts', '/shifts'],
    SHIFTS: ['/app/attendance', '/shifts'],
    LEAVE_MANAGEMENT: ['/app/leaves', '/app/leaves/dashboard', '/leaves', '/leave'],
    LEAVES: ['/app/leaves', '/app/leaves/dashboard', '/leaves', '/leave'],
    LEAVE: ['/app/leaves', '/app/leaves/dashboard', '/leaves', '/leave'],
    USERS: ['/app/users', '/users'],
    ROLES: ['/app/roles', '/roles'],
    AUDIT_LOGS: ['/app/audit-logs', '/app/compliance/audit-logs', '/audit-logs'],
    COMPANY_PROFILE: ['/app/administration/company-profile', '/app/company-profile', '/company-profile', '/administration/company-profile'],
    SYSTEM_SETTINGS: ['/app/administration/system-settings', '/app/settings', '/settings', '/app/system-settings', '/administration/system-settings'],
    SOCIAL_HUB: ['/app/social-hub', '/social-hub'],
    SUBSCRIPTION: ['/app/subscription'],
    BILLING_AND_SUBSCRIPTIONS: ['/app/subscription', '/app/subscription/invoices', '/app/billing', '/billing', '/subscription'],
    INVOICE: ['/app/subscription/invoices', '/app/invoice', '/app/invoices', '/invoice', '/invoices', '/app/billing', '/billing'],
    INVOICES: ['/app/subscription/invoices', '/app/invoice', '/app/invoices', '/invoice', '/invoices', '/app/billing', '/billing'],
    BILLING: ['/app/subscription/invoices', '/app/invoice', '/app/invoices', '/invoice', '/invoices', '/app/billing', '/billing'],
  };

  constructor() {
    this.hydrateFromStorage();

    // Listen to router navigation to auto-expand the active category
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        const url = event.urlAfterRedirects || event.url;
        this.currentUrl.set(url);
        this.autoExpandCategoryForUrl(url);
      });
  }

  /**
   * Primary Left Sidebar modules (placement === 'sidebar'), sorted by displayOrder ascending
   */
  readonly sidebarModules = computed(() => {
    return this.modules()
      .filter((m) => m.placement === 'sidebar')
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  });

  /**
   * Sidebar modules grouped by category strictly ordered by categoryOrder ascending,
   * with modules within each category ordered by displayOrder ascending.
   */
  readonly sidebarGroupedByCategory = computed<ModuleCategoryGroup[]>(() => {
    const sidebar = this.sidebarModules();
    const map = new Map<
      string,
      { category: string; categoryKey: string; categoryOrder: number; items: AppModuleItem[] }
    >();

    for (const item of sidebar) {
      const catName = item.categoryName || item.category || 'General';
      const catKey =
        item.categoryKey || catName.toUpperCase().replace(/\s+/g, '_');
      const catOrder =
        item.categoryOrder !== undefined && item.categoryOrder !== null
          ? Number(item.categoryOrder)
          : item.category_order !== undefined && item.category_order !== null
          ? Number(item.category_order)
          : item.categoryDisplayOrder !== undefined && item.categoryDisplayOrder !== null
          ? Number(item.categoryDisplayOrder)
          : 999;

      if (!map.has(catName)) {
        map.set(catName, {
          category: catName,
          categoryKey: catKey,
          categoryOrder: catOrder,
          items: [],
        });
      }
      map.get(catName)!.items.push(item);
    }

    const groups: ModuleCategoryGroup[] = [];
    for (const groupData of map.values()) {
      // Sort items within this category by displayOrder ascending
      groupData.items.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      groups.push({
        category: groupData.category,
        categoryKey: groupData.categoryKey,
        categoryOrder: groupData.categoryOrder,
        items: groupData.items,
      });
    }

    // Sort category groups strictly by categoryOrder ascending
    groups.sort((a, b) => (a.categoryOrder ?? 999) - (b.categoryOrder ?? 999));
    return groups;
  });

  /**
   * Settings Menu modules (placement === 'settings'), sorted by displayOrder ascending
   */
  readonly settingsModules = computed(() => {
    return this.modules()
      .filter((m) => m.placement === 'settings')
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  });

  /**
   * Hydrates initial state from localStorage to prevent flicker while live data loads
   */
  private hydrateFromStorage(): void {
    const raw = localStorage.getItem('user_modules');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.modules.set(parsed);
          this.buildHierarchiesFromFlatList(parsed);
          // Note: we leave loaded = false so route guards always validate with fresh API status
        }
      } catch {
        // invalid JSON in storage, ignore
      }
    }
  }

  /**
   * Checks if an authentication token exists in storage
   */
  hasAuthToken(): boolean {
    return !!(
      localStorage.getItem('access_token') ||
      localStorage.getItem('accessToken') ||
      localStorage.getItem('token') ||
      localStorage.getItem('jwt')
    );
  }

  /**
   * Load category-wise dynamic navigation hierarchy
   */
  loadNavigation(): Observable<NavigationData | null> {
    if (!this.hasAuthToken()) {
      return of(null);
    }

    this.loading.set(true);
    return this.api.get<any>('customer/modules/navigation').pipe(
      tap((res) => {
        const data = res?.data;
        if (data) {
          if (Array.isArray(data)) {
            this.modules.set(data);
            this.buildHierarchiesFromFlatList(data);
          } else {
            this.standaloneModules.set(data.standalone || []);
            const sortedCats = (data.categories || []).sort(
              (a: any, b: any) =>
                (a.categoryOrder ?? a.displayOrder ?? 999) -
                (b.categoryOrder ?? b.displayOrder ?? 999)
            );
            this.categories.set(sortedCats);
            this.workspaceModules.set(data.workspaceModules || []);
            this.autoExpandCategoryForUrl(this.currentUrl());
          }
          this.loaded.set(true);
        }
        this.loading.set(false);
      }),
      map(() => ({
        standalone: this.standaloneModules(),
        categories: this.categories(),
        workspaceModules: this.workspaceModules(),
      })),
      catchError(() => {
        // Fallback: load flat modules and build hierarchy
        return this.loadModules(true).pipe(
          map(() => ({
            standalone: this.standaloneModules(),
            categories: this.categories(),
            workspaceModules: this.workspaceModules(),
          }))
        );
      })
    );
  }

  /**
   * Fetch permitted tenant modules from GET /api/v1/modules (with backward compatibility)
   */
  loadModules(force = false): Observable<AppModuleItem[]> {
    if (!this.hasAuthToken()) {
      return of([]);
    }

    if (!force && this.loaded() && this.modules().length > 0) {
      return of(this.modules());
    }

    if (this.inFlight$ && !force) {
      return this.inFlight$;
    }

    this.loading.set(true);
    this.error.set(null);

    this.inFlight$ = this.api.get<ModulesResponse>('modules').pipe(
      tap((res) => {
        const moduleList: AppModuleItem[] = Array.isArray(res?.data) ? res.data : [];
        const rawCategories: SidebarCategory[] = Array.isArray(res?.categories) ? res.categories : [];

        this.modules.set(moduleList);

        if (rawCategories.length > 0) {
          const sortedCategories = rawCategories
            .map((c) => ({
              ...c,
              displayOrder: c.categoryOrder ?? c.displayOrder ?? 999,
              categoryOrder: c.categoryOrder ?? c.displayOrder ?? 999,
              modules: (c.modules || []).sort(
                (a: any, b: any) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
              ),
            }))
            .sort((a, b) => (a.categoryOrder ?? a.displayOrder ?? 999) - (b.categoryOrder ?? b.displayOrder ?? 999));

          this.categories.set(sortedCategories);

          // Partition standalone and workspace
          const workspace: SidebarModule[] = [];
          const standalones: SidebarModule[] = [];
          for (const mod of moduleList) {
            const sMod: SidebarModule = {
              _id: mod['_id'] || mod.moduleId || mod.moduleCode,
              name: mod.name,
              moduleCode: mod.moduleCode,
              route: mod.route,
              description: mod.description,
              icon: mod.icon,
              isCore: mod.isCore,
              isPremium: mod.isPremium,
              badge: mod['badge'] || (mod.isPremium ? 'Pro' : null),
              displayOrder: mod.displayOrder ?? 0,
              categoryOrder: mod.categoryOrder ?? mod.category_order ?? 999,
              categoryName: mod.categoryName || mod.category || 'General',
              categoryKey:
                mod.categoryKey ||
                (mod.categoryName || mod.category || 'General').toUpperCase().replace(/\s+/g, '_'),
              placement: mod.placement,
            };
            if (mod.placement === 'workspace') {
              workspace.push(sMod);
            } else if (mod.isCore && (mod.moduleCode === 'DASHBOARD' || !mod.category)) {
              standalones.push(sMod);
            }
          }
          this.workspaceModules.set(workspace.sort((a, b) => a.displayOrder - b.displayOrder));
          this.standaloneModules.set(standalones.sort((a, b) => a.displayOrder - b.displayOrder));
        } else {
          this.buildHierarchiesFromFlatList(moduleList);
        }

        this.loaded.set(true);
        try {
          localStorage.setItem('user_modules', JSON.stringify(moduleList));
        } catch {
          // ignore storage quota errors
        }
      }),
      map((res) => (Array.isArray(res?.data) ? res.data : [])),
      catchError((err) => {
        this.error.set(err?.error?.message || 'Failed to load accessible modules.');
        if (!this.modules().length) {
          this.modules.set([]);
        }
        this.loaded.set(true);
        return of(this.modules());
      }),
      finalize(() => {
        this.loading.set(false);
        this.inFlight$ = undefined;
      }),
      shareReplay(1)
    );

    return this.inFlight$;
  }

  /**
   * Helper to partition a flat module list into standalone, categories, and workspace items,
   * sorted strictly by categoryOrder ascending and module displayOrder ascending.
   */
  private buildHierarchiesFromFlatList(moduleList: AppModuleItem[]): void {
    const standalones: SidebarModule[] = [];
    const workspace: SidebarModule[] = [];
    const catMap = new Map<
      string,
      {
        categoryId: string;
        categoryName: string;
        categoryKey: string;
        categoryOrder: number;
        icon: string;
        modules: SidebarModule[];
      }
    >();

    for (const mod of moduleList) {
      const sMod: SidebarModule = {
        _id: mod['_id'] || mod.moduleId || mod.moduleCode,
        name: mod.name,
        moduleCode: mod.moduleCode,
        route: mod.route,
        description: mod.description,
        icon: mod.icon,
        isCore: mod.isCore,
        isPremium: mod.isPremium,
        badge: mod['badge'] || (mod.isPremium ? 'Pro' : null),
        displayOrder: mod.displayOrder ?? 0,
        categoryOrder: mod.categoryOrder ?? mod.category_order ?? 999,
        categoryName: mod.categoryName || mod.category || 'General',
        categoryKey:
          mod.categoryKey ||
          (mod.categoryName || mod.category || 'General').toUpperCase().replace(/\s+/g, '_'),
        placement: mod.placement,
      };

      if (mod.placement === 'workspace') {
        workspace.push(sMod);
      } else if (mod.placement === 'sidebar') {
        const catName = mod.categoryName || mod.category || 'General';
        const catOrder =
          mod.categoryOrder !== undefined && mod.categoryOrder !== null
            ? Number(mod.categoryOrder)
            : mod.category_order !== undefined && mod.category_order !== null
            ? Number(mod.category_order)
            : 999;
        const catId = mod.categoryId || `cat_${catName.toLowerCase().replace(/\s+/g, '_')}`;

        if (!catMap.has(catName)) {
          catMap.set(catName, {
            categoryId: catId,
            categoryName: catName,
            categoryKey:
              mod.categoryKey || catName.toUpperCase().replace(/\s+/g, '_'),
            categoryOrder: catOrder,
            icon: mod.categoryIcon || 'folder',
            modules: [],
          });
        }
        catMap.get(catName)!.modules.push(sMod);
      } else if (mod.isCore && (mod.moduleCode === 'DASHBOARD' || !mod.category)) {
        standalones.push(sMod);
      }
    }

    const categories: SidebarCategory[] = [];
    for (const catData of catMap.values()) {
      categories.push({
        _id: catData.categoryId,
        name: catData.categoryName,
        categoryName: catData.categoryName,
        categoryKey: catData.categoryKey,
        icon: catData.icon || catData.modules[0]?.icon || 'folder',
        placement: 'sidebar',
        displayOrder: catData.categoryOrder,
        categoryOrder: catData.categoryOrder,
        modules: catData.modules.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
      });
    }

    // Sort categories strictly as per categoryOrder ascending
    categories.sort(
      (a, b) =>
        (a.categoryOrder ?? a.displayOrder ?? 999) -
        (b.categoryOrder ?? b.displayOrder ?? 999)
    );

    this.standaloneModules.set(standalones.sort((a, b) => a.displayOrder - b.displayOrder));
    this.workspaceModules.set(workspace.sort((a, b) => a.displayOrder - b.displayOrder));
    this.categories.set(categories);

    this.autoExpandCategoryForUrl(this.currentUrl());
  }

  /**
   * Accordion Toggle
   */
  toggleCategory(categoryId: string): void {
    const current = new Set(this.expandedCategoryIds());
    if (current.has(categoryId)) {
      current.delete(categoryId);
    } else {
      current.add(categoryId);
    }
    this.expandedCategoryIds.set(current);
  }

  isCategoryExpanded(categoryId: string): boolean {
    return this.expandedCategoryIds().has(categoryId);
  }

  isCategoryActive(category: SidebarCategory): boolean {
    const url = this.currentUrl().split('?')[0].split('#')[0].replace(/\/+$/, '');
    return (category.modules || []).some((m) => {
      const resolved = this.resolveAppRoute(m.route);
      return (
        url === resolved ||
        url.startsWith(resolved + '/') ||
        Boolean(m.route && (url === m.route || url.startsWith(m.route + '/')))
      );
    });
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

  private autoExpandCategoryForUrl(url: string): void {
    const normalized = url.split('?')[0].split('#')[0].replace(/\/+$/, '');
    const cats = this.categories();

    for (const cat of cats) {
      const matches = (cat.modules || []).some((m) => {
        const resolved = this.resolveAppRoute(m.route);
        return (
          normalized === resolved ||
          normalized.startsWith(resolved + '/') ||
          Boolean(m.route && (normalized === m.route || normalized.startsWith(m.route + '/')))
        );
      });

      if (matches) {
        const current = new Set(this.expandedCategoryIds());
        current.add(cat._id || '');
        this.expandedCategoryIds.set(current);
        break;
      }
    }
  }

  /**
   * Clear module state upon logout
   */
  clearModules(): void {
    this.modules.set([]);
    this.standaloneModules.set([]);
    this.categories.set([]);
    this.workspaceModules.set([]);
    this.expandedCategoryIds.set(new Set<string>());
    this.loaded.set(false);
    this.loading.set(false);
    this.error.set(null);
    localStorage.removeItem('user_modules');
  }

  /**
   * Checks if user organization has a specific module active by code, alias, or typo variant
   */
  hasModule(moduleCode: string): boolean {
    if (!moduleCode) return false;
    const code = moduleCode.trim().toUpperCase();
    const activeModuleCodes = this.modules()
      .map((m) => m.moduleCode?.trim().toUpperCase())
      .filter(Boolean) as string[];

    // 1. Direct exact match
    if (activeModuleCodes.includes(code)) {
      return true;
    }

    // 2. Match via alias mapping for code
    const aliases = this.codeAliases[code] || [];
    if (aliases.some((alias) => activeModuleCodes.includes(alias))) {
      return true;
    }

    // 3. Match via reverse alias mapping for active modules
    for (const activeCode of activeModuleCodes) {
      const activeAliases = this.codeAliases[activeCode] || [];
      if (activeAliases.includes(code)) {
        return true;
      }
    }

    // 4. Fuzzy typo / plural tolerance (e.g. DEPARTMENTSD vs DEPARTMENTS)
    for (const activeCode of activeModuleCodes) {
      if (
        activeCode.startsWith(code) ||
        code.startsWith(activeCode) ||
        activeCode.replace(/S$/, '') === code.replace(/S$/, '') ||
        activeCode.replace(/D$/, '') === code
      ) {
        return true;
      }
    }

    return false;
  }

  /**
   * Resolves module route to a full UI app route (e.g. '/dashboard' -> '/app/home')
   */
  resolveAppRoute(itemOrRoute: AppModuleItem | SidebarModule | string): string {
    const route = typeof itemOrRoute === 'string' ? itemOrRoute : itemOrRoute.route;
    if (!route) return '/app/home';

    if (this.routeAliases[route]) {
      return this.routeAliases[route];
    }

    if (route.startsWith('/app/')) {
      return route;
    }

    return route.startsWith('/') ? `/app${route}` : `/app/${route}`;
  }

  /**
   * Checks whether the current user has access to a given route or URL
   */
  hasRouteAccess(urlOrPath: string): boolean {
    // If not loaded yet, allow guard to handle async loading
    if (!this.loaded()) {
      return true;
    }

    const normalizedUrl = urlOrPath.split('?')[0].split('#')[0].replace(/\/+$/, '');

    // Core safe non-module routes always allowed
    const alwaysAllowed = [
      '',
      '/',
      '/app',
      '/app/home',
      '/app/dashboard',
      '/app/welcome',
      '/app/organizations/user-profile',
      '/app/user-profile',
    ];

    if (
      alwaysAllowed.some(
        (path) =>
          normalizedUrl === path ||
          (path !== '' && path !== '/' && path !== '/app' && normalizedUrl.startsWith(path + '/'))
      )
    ) {
      return true;
    }

    const currentModules = this.modules();
    if (currentModules.length === 0) {
      return false;
    }

    // 1. Direct match with active module route
    for (const mod of currentModules) {
      const resolved = this.resolveAppRoute(mod);
      if (
        normalizedUrl === resolved ||
        normalizedUrl.startsWith(resolved + '/') ||
        (mod.route && (normalizedUrl === mod.route || normalizedUrl.startsWith(mod.route + '/')))
      ) {
        return true;
      }
    }

    // 2. Match via moduleCodePaths mapping for each ACTIVE module
    for (const mod of currentModules) {
      const code = mod.moduleCode?.toUpperCase() || '';
      const paths = this.moduleCodePaths[code] || [];
      for (const p of paths) {
        if (normalizedUrl === p || normalizedUrl.startsWith(p + '/')) {
          return true;
        }
      }
    }

    // 3. Reverse lookup: check if normalizedUrl belongs to a defined moduleCode
    // If it belongs to a moduleCode but that module is NOT active in this.modules(), reject!
    for (const [code, paths] of Object.entries(this.moduleCodePaths)) {
      for (const p of paths) {
        if (normalizedUrl === p || normalizedUrl.startsWith(p + '/')) {
          return this.hasModule(code);
        }
      }
    }

    return false;
  }
}
