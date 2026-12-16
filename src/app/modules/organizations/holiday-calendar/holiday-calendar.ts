import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, debounceTime, finalize, takeUntil, timeout } from 'rxjs';
import { PermissionService } from '../../../core/services/permission.service';
import { Holiday, HolidayFilters, HolidayMeta, HolidayPayload, HolidaySummary, HolidayType } from './holiday-calendar.model';
import { HolidayCalendarService } from './holiday-calendar.service';

interface CalendarCell { date: string; day: number; current: boolean; holidays: Holiday[]; }

@Component({
  selector: 'app-holiday-calendar',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './holiday-calendar.html',
  styleUrl: './holiday-calendar.scss',
})
export class HolidayCalendar implements OnInit, OnDestroy {
  private readonly service = inject(HolidayCalendarService);
  private readonly permissions = inject(PermissionService);
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyed$ = new Subject<void>();
  private readonly search$ = new Subject<string>();
  private listRequestId = 0;

  month = this.localDate().slice(0, 7);
  readonly todayDate = this.localDate();
  holidays: Holiday[] = [];
  upcoming: Holiday[] = [];
  allHolidays: Holiday[] = [];
  showAllHolidays = false;
  loadingAllHolidays = false;
  allHolidaysError = '';
  summary: HolidaySummary | null = null;
  meta: HolidayMeta | null = null;
  cells: CalendarCell[] = [];
  loading = false;
  saving = false;
  error = '';
  notice = '';
  showForm = false;
  showEmptyPrompt = false;
  private emptyPromptDismissed = false;
  editing: Holiday | null = null;
  deleteTarget: Holiday | null = null;
  fieldErrors: Record<string, string> = {};
  filters: HolidayFilters = { month: this.month, locationId: '', type: '', status: 'active', search: '', page: 1, limit: 50, sort: 'date', order: 'asc' };

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    date: ['', [Validators.required, Validators.pattern(/^\d{4}-\d{2}-\d{2}$/)]],
    type: ['company' as HolidayType, Validators.required],
    appliesTo: ['all' as 'all' | 'locations', Validators.required],
    locationIds: [[] as string[]],
    isPaid: [true], description: ['', Validators.maxLength(500)],
    color: ['#3B66ED', Validators.pattern(/^$|^#[0-9A-Fa-f]{6}$/)],
    status: ['active' as 'active' | 'inactive', Validators.required],
  });

  get monthLabel(): string { const [y, m] = this.month.split('-').map(Number); return new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1)); }
  can(permission: string): boolean { return this.permissions.has(permission); }

  ngOnInit(): void {
    this.buildCalendar();
    this.form.controls.appliesTo.valueChanges.pipe(takeUntil(this.destroyed$)).subscribe((value) => { if (value === 'all') this.form.controls.locationIds.setValue([]); });
    this.search$.pipe(debounceTime(350), takeUntil(this.destroyed$)).subscribe((value) => { this.filters.search = value.trim(); this.loadList(); });
    this.loadAll();
  }
  ngOnDestroy(): void { this.destroyed$.next(); this.destroyed$.complete(); }

  loadAll(): void {
    this.loadList();
    this.loadSupportingData();
  }
  loadList(): void {
    const requestId = ++this.listRequestId;
    this.error = '';
    this.service.list(this.filters).pipe(
      timeout(15000),
      finalize(() => {
        this.loading = false;
        this.cdr.markForCheck();
      }),
      takeUntil(this.destroyed$),
    ).subscribe({
      next: (result) => {
        if (requestId !== this.listRequestId) return;
        this.holidays = result.holidays;
        this.buildCalendar();
        this.loading = false;
      },
      error: (e: HttpErrorResponse) => {
        if (requestId !== this.listRequestId) return;
        this.error = this.errorMessage(e, 'Holidays could not be loaded. Please verify the GET /api/v1/holidays endpoint.');
      },
    });
  }
  private loadSupportingData(): void {
    this.service.meta().pipe(
      timeout(15000),
      finalize(() => this.cdr.markForCheck()),
      takeUntil(this.destroyed$),
    ).subscribe({
      next: (meta) => this.meta = meta,
      error: (e: HttpErrorResponse) => this.error = this.errorMessage(e, 'Holiday form metadata could not be loaded.'),
    });
    this.service.summary(Number(this.month.slice(0, 4)), this.localDate(), this.filters.locationId)
      .pipe(
        timeout(15000),
        finalize(() => this.cdr.markForCheck()),
        takeUntil(this.destroyed$),
      ).subscribe({
        next: (summary) => {
          this.summary = summary;
          if (!this.upcoming.length && summary.nextHoliday) this.upcoming = [this.holidayFromSummary(summary.nextHoliday)];
        },
        error: () => this.summary = null,
      });
    this.service.upcoming(this.localDate(), this.filters.locationId)
      .pipe(
        timeout(15000),
        finalize(() => this.cdr.markForCheck()),
        takeUntil(this.destroyed$),
      ).subscribe({
        next: (upcoming) => {
          this.upcoming = upcoming.length
            ? upcoming
            : this.summary?.nextHoliday
              ? [this.holidayFromSummary(this.summary.nextHoliday)]
              : [];
        },
        error: () => {
          this.upcoming = this.summary?.nextHoliday ? [this.holidayFromSummary(this.summary.nextHoliday)] : [];
        },
      });
    this.service.hasHolidays(Number(this.month.slice(0, 4)))
      .pipe(
        timeout(15000),
        finalize(() => this.cdr.markForCheck()),
        takeUntil(this.destroyed$),
      ).subscribe({
        next: (hasHolidays) => {
          this.showEmptyPrompt = !hasHolidays && this.can('holidays.create') && !this.emptyPromptDismissed && !this.showForm;
        },
        error: () => this.showEmptyPrompt = false,
      });
  }
  changeMonth(offset: number): void {
    const [y, m] = this.month.split('-').map(Number); const date = new Date(y, m - 1 + offset, 1);
    this.month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`; this.filters.month = this.month; this.loadAll();
  }
  today(): void { this.month = this.localDate().slice(0, 7); this.filters.month = this.month; this.loadAll(); }
  showNextHolidayMonth(): void {
    const date = this.summary?.nextHoliday?.date;
    if (!date) return;
    this.month = date.slice(0, 7); this.filters.month = this.month; this.loadAll();
  }
  setFilter(field: 'locationId' | 'type' | 'status', value: string): void {
    if (field === 'locationId') this.filters.locationId = value;
    else if (field === 'type') this.filters.type = value as HolidayFilters['type'];
    else this.filters.status = value as HolidayFilters['status'];
    this.loadAll();
  }
  search(value: string): void { this.search$.next(value); }

  openAllHolidays(): void {
    this.showAllHolidays = true;
    this.loadingAllHolidays = true;
    this.allHolidaysError = '';
    this.allHolidays = [];
    this.service.all(Number(this.month.slice(0, 4))).pipe(
      timeout(15000),
      finalize(() => {
        this.loadingAllHolidays = false;
        this.cdr.markForCheck();
      }),
      takeUntil(this.destroyed$),
    ).subscribe({
      next: (holidays) => this.allHolidays = holidays,
      error: (e: HttpErrorResponse) => {
        this.allHolidaysError = this.errorMessage(e, 'All holidays could not be loaded.');
      },
    });
  }
  closeAllHolidays(): void { this.showAllHolidays = false; }

  openCreate(date = ''): void {
    if (!this.can('holidays.create')) return;
    this.dismissEmptyPrompt();
    const defaults = this.meta?.defaults;
    this.editing = null; this.fieldErrors = {}; this.form.reset({ name: '', date, type: defaults?.type || 'company', appliesTo: defaults?.appliesTo || 'all', locationIds: [], isPaid: defaults?.isPaid ?? true, description: '', color: '#3B66ED', status: defaults?.status || 'active' }); this.showForm = true;
  }
  addFromEmptyPrompt(): void { this.openCreate(); }
  dismissEmptyPrompt(): void { this.showEmptyPrompt = false; this.emptyPromptDismissed = true; }
  openEdit(item: Holiday): void {
    if (!this.can('holidays.update')) return;
    this.editing = item; this.fieldErrors = {}; this.form.reset({ name: item.name, date: item.date, type: item.type, appliesTo: item.appliesTo, locationIds: [...item.locationIds], isPaid: item.isPaid, description: item.description, color: item.color || '#3B66ED', status: item.status }); this.showForm = true;
  }
  closeForm(): void { if (!this.saving) this.showForm = false; }
  toggleLocation(id: string, checked: boolean): void {
    const values = new Set(this.form.controls.locationIds.value); checked ? values.add(id) : values.delete(id);
    this.form.controls.locationIds.setValue([...values]); this.form.controls.locationIds.markAsTouched();
  }
  save(): void {
    this.fieldErrors = {};
    if (this.form.invalid || (this.form.controls.appliesTo.value === 'locations' && !this.form.controls.locationIds.value.length)) {
      this.form.markAllAsTouched(); if (!this.form.controls.locationIds.value.length) this.fieldErrors['locationIds'] = 'Select at least one location.'; return;
    }
    const raw = this.form.getRawValue(); const payload: HolidayPayload = { ...raw, name: raw.name.trim(), description: raw.description.trim(), locationIds: raw.appliesTo === 'all' ? [] : [...new Set(raw.locationIds)] };
    this.saving = true;
    const request = this.editing ? this.service.update(this.editing.id, this.changedPayload(payload, this.editing)) : this.service.create(payload);
    request.pipe(
      finalize(() => this.cdr.markForCheck()),
      takeUntil(this.destroyed$),
    ).subscribe({
      next: (res) => {
        this.notice = res.message || `Holiday ${this.editing ? 'updated' : 'created'} successfully.`;
        this.showForm = false; this.showEmptyPrompt = false; this.emptyPromptDismissed = true; this.saving = false;
        if (res.data?.id) {
          this.holidays = this.editing
            ? this.holidays.map((item) => item.id === res.data.id ? res.data : item)
            : [...this.holidays.filter((item) => item.id !== res.data.id), res.data];
          this.buildCalendar();
        }
        this.loadAll();
      },
      error: (e: HttpErrorResponse) => { this.applyApiErrors(e); this.saving = false; },
    });
  }
  confirmDelete(): void {
    if (!this.deleteTarget || !this.can('holidays.delete')) return;
    this.saving = true; this.service.delete(this.deleteTarget.id).pipe(
      finalize(() => this.cdr.markForCheck()),
      takeUntil(this.destroyed$),
    ).subscribe({
      next: (res) => { this.notice = res.message || 'Holiday deleted successfully.'; this.deleteTarget = null; this.saving = false; this.loadAll(); },
      error: (e: HttpErrorResponse) => { this.error = this.errorMessage(e, 'Holiday could not be deleted.'); this.saving = false; this.deleteTarget = null; },
    });
  }
  typeLabel(type: HolidayType): string { return this.meta?.types.find((item) => item.value === type)?.label || ({ company: 'Company holiday', optional: 'Optional holiday', regional: 'Regional holiday' })[type]; }
  locationLabel(item: Pick<Holiday, 'appliesTo' | 'locations'>): string { return item.appliesTo === 'all' ? 'All locations' : item.locations.map((l) => l.name).join(', ') || 'Selected locations'; }
  dayParts(date: string): { day: string; month: string } { const [, m, d] = date.split('-').map(Number); return { day: String(d).padStart(2, '0'), month: new Intl.DateTimeFormat(undefined, { month: 'short' }).format(new Date(2000, m - 1, 1)).toUpperCase() }; }

  private buildCalendar(): void {
    const [year, month] = this.month.split('-').map(Number); const first = new Date(year, month - 1, 1); const start = new Date(year, month - 1, 1 - first.getDay());
    this.cells = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; return { date, day: d.getDate(), current: d.getMonth() === month - 1, holidays: this.holidays.filter((h) => h.date === date) }; });
  }
  private changedPayload(payload: HolidayPayload, original: Holiday): Partial<HolidayPayload> {
    const changed: Partial<HolidayPayload> = {}; (Object.keys(payload) as Array<keyof HolidayPayload>).forEach((key) => { if (JSON.stringify(payload[key]) !== JSON.stringify(original[key])) (changed as Record<string, unknown>)[key] = payload[key]; }); return changed;
  }
  private holidayFromSummary(item: NonNullable<HolidaySummary['nextHoliday']>): Holiday {
    return {
      id: item.id, name: item.name, date: item.date.slice(0, 10), type: item.type,
      appliesTo: item.appliesTo, locationIds: item.locationIds || [], locations: item.locations || [],
      isPaid: item.isPaid, description: '', color: '', status: 'active',
      createdBy: { id: '', name: null }, createdAt: '', updatedAt: '',
      dayOfWeek: this.calendarDayName(item.date),
    };
  }
  private calendarDayName(date: string): string {
    const [year, month, day] = date.slice(0, 10).split('-').map(Number);
    return new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(new Date(year, month - 1, day));
  }
  private applyApiErrors(error: HttpErrorResponse): void {
    const errors = error.error?.errors; if (Array.isArray(errors)) errors.forEach((item: { field?: string; message?: string }) => { if (item.field && item.message) this.fieldErrors[item.field] = item.message; });
    this.error = error.status === 409 ? 'A holiday with the same date and applicability already exists.' : this.errorMessage(error, 'Holiday could not be saved.');
  }
  private errorMessage(error: HttpErrorResponse, fallback: string): string { return error.error?.message || (error.status === 403 ? 'You do not have permission to perform this action.' : fallback); }
  private localDate(): string { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
}
