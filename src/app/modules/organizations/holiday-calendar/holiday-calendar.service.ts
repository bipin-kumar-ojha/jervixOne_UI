import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, retry, shareReplay, switchMap, timer } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Holiday, HolidayFilters, HolidayMeta, HolidayPage, HolidayPayload, HolidaySummary } from './holiday-calendar.model';

interface Envelope<T> { success: boolean; message?: string; data: T; pagination?: Partial<HolidayPage['pagination']>; }
type HolidayListData = Holiday[] | { holidays?: Holiday[]; pagination?: Partial<HolidayPage['pagination']> };

@Injectable({ providedIn: 'root' })
export class HolidayCalendarService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/holidays`;
  private meta$?: Observable<HolidayMeta>;

  list(filters: HolidayFilters): Observable<HolidayPage> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([key, value]) => { if (value !== '') params = params.set(key, String(value)); });
    return this.http.get<Envelope<HolidayListData>>(this.endpoint, { params }).pipe(
      retry({ count: 2, delay: (_error, attempt) => timer(attempt * 400) }),
      map((res) => {
      const holidays = this.extractHolidays(res.data).map((item) => this.normalizeHoliday(item));
      const pagination = res.pagination || (!Array.isArray(res.data) ? res.data?.pagination : undefined);
      return {
      holidays,
      pagination: {
        page: Number(pagination?.page) || filters.page, limit: Number(pagination?.limit) || filters.limit,
        total: Number(pagination?.total) || holidays.length,
        totalPages: Number(pagination?.totalPages) || Math.ceil((Number(pagination?.total) || holidays.length) / filters.limit),
      },
    }; }));
  }
  hasHolidays(year: number): Observable<boolean> {
    const params = new HttpParams()
      .set('year', year)
      .set('status', 'active')
      .set('page', 1)
      .set('limit', 1)
      .set('sort', 'date')
      .set('order', 'asc');
    return this.http.get<Envelope<HolidayListData>>(this.endpoint, { params }).pipe(map((res) => {
      const holidays = this.extractHolidays(res.data);
      const pagination = res.pagination || (!Array.isArray(res.data) ? res.data?.pagination : undefined);
      return (Number(pagination?.total) || holidays.length) > 0;
    }));
  }
  summary(year: number, from: string, locationId = ''): Observable<HolidaySummary> {
    let params = new HttpParams().set('year', year).set('from', from);
    if (locationId) params = params.set('locationId', locationId);
    return this.http.get<Envelope<HolidaySummary>>(`${this.endpoint}/summary`, { params }).pipe(map((r) => r.data));
  }
  upcoming(from: string, locationId = ''): Observable<Holiday[]> {
    let params = new HttpParams().set('from', from).set('days', 90).set('limit', 10);
    if (locationId) params = params.set('locationId', locationId);
    return this.http.get<Envelope<HolidayListData>>(`${this.endpoint}/upcoming`, { params }).pipe(
      retry({ count: 2, delay: (_error, attempt) => timer(attempt * 400) }),
      map((r) => this.extractHolidays(r.data).map((item) => this.normalizeHoliday(item))),
    );
  }
  all(year: number): Observable<Holiday[]> {
    return this.allPage(year, 1).pipe(
      switchMap((first) => {
        const totalPages = Math.max(1, Number(first.pagination?.totalPages) || 1);
        if (totalPages === 1) return of(this.normalizedHolidays(first.data));
        const remainingPages = Array.from(
          { length: totalPages - 1 },
          (_, index) => this.allPage(year, index + 2),
        );
        return forkJoin(remainingPages).pipe(
          map((pages) => [
            ...this.normalizedHolidays(first.data),
            ...pages.flatMap((page) => this.normalizedHolidays(page.data)),
          ]),
        );
      }),
    );
  }
  meta(refresh = false): Observable<HolidayMeta> {
    if (refresh || !this.meta$) this.meta$ = this.http.get<Envelope<HolidayMeta>>(`${this.endpoint}/meta`).pipe(map((r) => r.data), shareReplay(1));
    return this.meta$;
  }
  create(payload: HolidayPayload): Observable<Envelope<Holiday>> { return this.http.post<Envelope<Holiday>>(this.endpoint, payload); }
  update(id: string, payload: Partial<HolidayPayload>): Observable<Envelope<Holiday>> { return this.http.patch<Envelope<Holiday>>(`${this.endpoint}/${encodeURIComponent(id)}`, payload); }
  delete(id: string): Observable<Envelope<{ id: string }>> { return this.http.delete<Envelope<{ id: string }>>(`${this.endpoint}/${encodeURIComponent(id)}`); }

  private allPage(year: number, page: number): Observable<Envelope<HolidayListData>> {
    const params = new HttpParams()
      .set('year', year)
      .set('page', page)
      .set('limit', 50)
      .set('sort', 'date')
      .set('order', 'asc');
    return this.http.get<Envelope<HolidayListData>>(this.endpoint, { params });
  }

  private normalizedHolidays(data: HolidayListData): Holiday[] {
    return this.extractHolidays(data).map((item) => this.normalizeHoliday(item));
  }

  private extractHolidays(data: HolidayListData | unknown): Holiday[] {
    if (Array.isArray(data)) return data as Holiday[];
    if (!data || typeof data !== 'object') return [];
    const value = data as Record<string, unknown>;
    for (const key of ['holidays', 'items', 'results', 'docs']) if (Array.isArray(value[key])) return value[key] as Holiday[];
    return [];
  }
  private normalizeHoliday(value: Holiday & { _id?: string }): Holiday {
    const rawDate = String(value?.date || '');
    return {
      ...value,
      id: value?.id || value?._id || '',
      date: rawDate.length >= 10 ? rawDate.slice(0, 10) : rawDate,
      locationIds: Array.isArray(value?.locationIds) ? value.locationIds : [],
      locations: Array.isArray(value?.locations) ? value.locations : [],
      description: value?.description || '',
      color: value?.color || '',
      status: value?.status || 'active',
    };
  }
}
