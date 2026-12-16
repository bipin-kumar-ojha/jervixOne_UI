import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { debounceTime, distinctUntilChanged, finalize, Subject } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AlertService } from '../../../../../core/services/alert.service';
import { PermissionService } from '../../../../../core/services/permission.service';
import { SalaryComponent, SalaryComponentDrawerMode, SalaryComponentQuery, SALARY_COMPONENT_PERMISSIONS, humanizeSalaryValue } from '../../models/salary-component.model';
import { SalaryComponentsService } from '../../services/salary-components.service';
import { SalaryComponentDrawer } from '../../components/salary-component-drawer/salary-component-drawer';
import { SalaryStatusChip } from '../../components/status-chip/status-chip';

@Component({ selector: 'app-salary-components-list', standalone: true, imports: [CommonModule, FormsModule, SalaryComponentDrawer, SalaryStatusChip], templateUrl: './salary-components-list.html', styleUrl: './salary-components-list.scss' })
export class SalaryComponentsList implements OnInit {
  readonly Math = Math;
  private readonly service = inject(SalaryComponentsService); private readonly alerts = inject(AlertService); private readonly permission = inject(PermissionService);
  private readonly route = inject(ActivatedRoute); private readonly router = inject(Router); private readonly destroyRef = inject(DestroyRef); private readonly searchChanges = new Subject<string>();
  readonly permissionKeys = SALARY_COMPONENT_PERMISSIONS; readonly humanize = humanizeSalaryValue;
  readonly items = signal<SalaryComponent[]>([]); readonly loading = signal(true); readonly failed = signal(''); readonly total = signal(0); readonly totalPages = signal(0); readonly actionId = signal(''); readonly settingUp = signal(false);
  readonly drawerOpen = signal(false); readonly drawerMode = signal<SalaryComponentDrawerMode>('view'); readonly selected = signal<SalaryComponent | null>(null);
  search = ''; category = ''; calculationType = ''; status = ''; isTaxable = ''; isAttendanceLinked = ''; page = 1; limit = 25; sortBy = 'displayOrder'; sortOrder: 'asc' | 'desc' = 'asc';

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap; this.search = q.get('search') || ''; this.category = q.get('category') || ''; this.calculationType = q.get('calculationType') || ''; this.status = q.get('status') || ''; this.isTaxable = q.get('isTaxable') || ''; this.isAttendanceLinked = q.get('isAttendanceLinked') || ''; this.page = Math.max(1, Number(q.get('page')) || 1); this.limit = [10, 25, 50, 100].includes(Number(q.get('limit'))) ? Number(q.get('limit')) : 25; this.sortBy = q.get('sortBy') || 'displayOrder'; this.sortOrder = q.get('sortOrder') === 'desc' ? 'desc' : 'asc';
    this.searchChanges.pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef)).subscribe(() => { this.page = 1; this.refresh(); });
    this.load(); this.openLegacyDrawer();
  }
  can(permission: string): boolean { return this.permission.has(permission); }
  searchChanged(): void { this.searchChanges.next(this.search); }
  filtersChanged(): void { this.page = 1; this.refresh(); }
  clearFilters(): void { this.search = this.category = this.calculationType = this.status = this.isTaxable = this.isAttendanceLinked = ''; this.page = 1; this.refresh(); }
  hasFilters(): boolean { return !!(this.search || this.category || this.calculationType || this.status || this.isTaxable || this.isAttendanceLinked); }
  sort(column: string): void { if (this.sortBy === column) this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc'; else { this.sortBy = column; this.sortOrder = 'asc'; } this.page = 1; this.refresh(); }
  sortIcon(column: string): string { return this.sortBy !== column ? '↕' : this.sortOrder === 'asc' ? '↑' : '↓'; }
  previous(): void { if (this.page > 1) { this.page--; this.refresh(); } }
  next(): void { if (this.page < this.totalPages()) { this.page++; this.refresh(); } }
  changeLimit(): void { this.page = 1; this.refresh(); }
  openCreate(): void { this.selected.set(null); this.drawerMode.set('create'); this.drawerOpen.set(true); }
  openView(item: SalaryComponent): void { this.selected.set(item); this.drawerMode.set('view'); this.drawerOpen.set(true); }
  openEdit(item: SalaryComponent): void { this.selected.set(item); this.drawerMode.set('edit'); this.drawerOpen.set(true); }
  closeDrawer(): void { this.drawerOpen.set(false); this.selected.set(null); this.cleanLegacyParams(); }
  changeDrawerMode(mode: SalaryComponentDrawerMode): void { this.drawerMode.set(mode); }
  drawerSaved(item: SalaryComponent): void { this.closeDrawer(); const index = this.items().findIndex((row) => row.id === item.id); if (index >= 0) this.items.update((rows) => rows.map((row) => row.id === item.id ? item : row)); else this.load(); }
  value(item: SalaryComponent): string { if (item.calculationType === 'percentage') return `${item.percentage || 0}% of ${this.humanize(item.percentageBase)}`; if (item.calculationType === 'formula_placeholder') return 'Formula pending'; return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(item.defaultValue || 0); }
  categoryClass(item: SalaryComponent): string { return `category category--${item.category}`; }

  async toggleStatus(item: SalaryComponent): Promise<void> {
    if (this.actionId()) return; const activating = item.status === 'inactive'; let reason: string | undefined;
    if (activating) { const confirmed = await this.alerts.confirm('Activate Salary Component', `${item.name} (${item.code}) will become available for salary structures.`, 'Activate'); if (!confirmed) return; }
    else { const value = await this.alerts.prompt('Deactivate Salary Component', `${item.name} (${item.code}) — provide a reason. It will not be available for new salary structures; historical payroll remains unchanged.`); if (!value) return; reason = value; }
    this.actionId.set(item.id); this.service.updateStatus(item.id, activating ? 'active' : 'inactive', reason).pipe(finalize(() => this.actionId.set(''))).subscribe({ next: (response) => { this.items.update((rows) => rows.map((row) => row.id === item.id ? { ...row, ...response.data } : row)); void this.alerts.success(activating ? 'Component activated' : 'Component deactivated', response.message); }, error: (error) => void this.alerts.error('Status update failed', this.alerts.messageFrom(error, 'The status could not be updated.')) });
  }
  async setupDefaults(): Promise<void> { const confirmed = await this.alerts.confirm('Setup Default Components', 'Standard salary components will be created for this organization. Existing components will not be duplicated.', 'Setup Components'); if (!confirmed) return; this.settingUp.set(true); this.service.setup().pipe(finalize(() => this.settingUp.set(false))).subscribe({ next: (response) => { const summary = response.data; const detail = summary ? `${summary.createdCount ?? 0} created, ${summary.existingCount ?? 0} already existed.` : response.message; void this.alerts.success('Default components ready', detail); this.load(); }, error: (error) => void this.alerts.error('Setup failed', this.alerts.messageFrom(error, 'Default components could not be initialized.')) }); }
  retry(): void { this.load(); }
  private refresh(): void { this.syncQuery(); this.load(); }
  private load(): void { this.loading.set(true); this.failed.set(''); this.service.list(this.query()).pipe(finalize(() => this.loading.set(false))).subscribe({ next: (result) => { this.items.set(result.data); this.total.set(result.pagination.total); this.totalPages.set(result.pagination.totalPages); }, error: (error) => { this.items.set([]); this.failed.set(this.alerts.messageFrom(error, 'Salary components could not be loaded.')); if (error?.status === 403) void this.alerts.error('Access denied', this.failed()); } }); }
  private query(): SalaryComponentQuery { return { search: this.search, category: this.category, calculationType: this.calculationType, status: this.status, isTaxable: this.isTaxable, isAttendanceLinked: this.isAttendanceLinked, page: this.page, limit: this.limit, sortBy: this.sortBy, sortOrder: this.sortOrder }; }
  private syncQuery(): void { const query = this.query(); const queryParams = Object.fromEntries(Object.entries(query).filter(([, value]) => value !== '')); void this.router.navigate([], { relativeTo: this.route, queryParams, replaceUrl: true }); }
  private openLegacyDrawer(): void { const mode = this.route.snapshot.queryParamMap.get('drawer'); const id = this.route.snapshot.queryParamMap.get('componentId'); if (mode === 'create' && this.can(this.permissionKeys.create)) this.openCreate(); else if (mode === 'edit' && id && this.can(this.permissionKeys.update)) { this.selected.set({ id } as SalaryComponent); this.drawerMode.set('edit'); this.drawerOpen.set(true); } }
  private cleanLegacyParams(): void { if (this.route.snapshot.queryParamMap.has('drawer')) void this.router.navigate([], { relativeTo: this.route, queryParams: { drawer: null, componentId: null }, queryParamsHandling: 'merge', replaceUrl: true }); }
}
