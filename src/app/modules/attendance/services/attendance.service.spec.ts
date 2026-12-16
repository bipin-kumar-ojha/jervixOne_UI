import '@angular/compiler';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import { AttendanceFilter } from '../models/attendance.model';
import { AttendanceService } from './attendance.service';

try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // The Angular test builder initializes this globally.
}

describe('AttendanceService', () => {
  let service: AttendanceService;
  let http: HttpTestingController;
  const filters: AttendanceFilter = {
    search: 'Aarav', date: '2026-07-22', department: '', team: '', departmentId: 'dept-1', teamId: 'team-1',
    status: 'Present', workMode: 'Office', sortBy: 'employee', sortDirection: 'asc', page: 2, limit: 20,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AttendanceService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
  });

  it('constructs server-side list filters and normalizes pagination', () => {
    service.getAttendanceRecords(filters).subscribe((result) => {
      expect(result.pagination.total).toBe(48);
      expect(result.records[0].workingMinutes).toBe(492);
    });
    const request = http.expectOne((item) => item.url === `${environment.apiBaseUrl}/attendance`);
    expect(request.request.params.get('departmentId')).toBe('dept-1');
    expect(request.request.params.get('teamId')).toBe('team-1');
    expect(request.request.params.get('page')).toBe('2');
    request.flush({ success: true, data: [{ _id: 'a1', employeeName: 'Aarav', totalWorkingMinutes: 492 }], pagination: { page: 2, limit: 20, total: 48, pages: 3 } });
  });

  it('does not add identity or timestamp fields to check-in', () => {
    service.checkIn({ workMode: 'Office', note: 'Starting work' }).subscribe();
    const request = http.expectOne(`${environment.apiBaseUrl}/attendance/check-in`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ workMode: 'Office', note: 'Starting work' });
    expect(request.request.body['timestamp']).toBeUndefined();
    expect(request.request.body['employeeId']).toBeUndefined();
    expect(request.request.body['organizationId']).toBeUndefined();
    request.flush({ success: true, message: 'Checked in', data: { state: 'working', status: 'Present', serverCurrentTime: '2026-07-22T08:00:00.000Z' } });
  });

  it('sends an empty body when ending a break', () => {
    service.endBreak().subscribe();
    const request = http.expectOne(`${environment.apiBaseUrl}/attendance/break/end`);
    expect(request.request.body).toEqual({});
    request.flush({ success: true, data: { state: 'working', status: 'Present' } });
  });

  it('sends the selected month for personal history', () => {
    service.getMyAttendanceHistory('2026-07', 1, 31).subscribe();
    const request = http.expectOne((item) => item.url.endsWith('/attendance/my/history'));
    expect(request.request.params.get('month')).toBe('2026-07');
    expect(request.request.params.get('limit')).toBe('31');
    request.flush({ success: true, data: { history: [], calendar: [], summary: {} } });
  });

  it('uses the new today endpoint and centrally normalizes legacy fields', () => {
    service.getTodayAttendance().subscribe((record) => {
      expect(record.state).toBe('checked_in');
      expect(record.checkOutAt).toBe('2026-07-22T17:00:00.000Z');
      expect(record.source).toBe('portal');
      expect(record.channel).toBe('web');
    });
    const request = http.expectOne(`${environment.apiBaseUrl}/attendance/today`);
    request.flush({ success: true, data: { state: 'working', checkoutAt: '2026-07-22T17:00:00.000Z', source: 'web' } });
  });

  it('never sends organizationId when creating manual attendance', () => {
    service.createManualAttendance({ employeeId: 'employee-1', attendanceDate: '2026-07-22', status: 'Present', manualUpdateReason: 'Device outage' }).subscribe();
    const request = http.expectOne(`${environment.apiBaseUrl}/attendance/manual`);
    expect(request.request.body.organizationId).toBeUndefined();
    expect(request.request.body.employeeId).toBe('employee-1');
    request.flush({ success: true, data: { _id: 'attendance-1' } });
  });

  it('normalizes compatibility attendance setting fields', () => {
    service.getAttendanceSettings().subscribe((settings) => {
      expect(settings.graceMinutes).toBe(12);
      expect(settings.fullDayMinutes).toBe(480);
      expect(settings.halfDayMinutes).toBe(240);
      expect(settings.weekendDays).toEqual(['Saturday', 'Sunday']);
    });
    const request = http.expectOne(`${environment.apiBaseUrl}/attendance/settings`);
    request.flush({ success: true, data: { gracePeriodMinutes: 12, fullDayRequiredMinutes: 480, halfDayMinimumMinutes: 240, weeklyOffs: ['Saturday', 'Sunday'] } });
  });

  it('sends only canonical changed settings without organization identity', () => {
    service.updateAttendanceSettings({ officeStartTime: '10:00', graceMinutes: 15 }).subscribe();
    const request = http.expectOne(`${environment.apiBaseUrl}/attendance/settings`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ officeStartTime: '10:00', graceMinutes: 15 });
    expect(request.request.body.organizationId).toBeUndefined();
    expect(request.request.body.gracePeriodMinutes).toBeUndefined();
    request.flush({ success: true, message: 'Settings updated', data: { officeStartTime: '10:00', graceMinutes: 15 } });
  });

  it('requests attendance exports as a Blob response', () => {
    service.exportAttendance(filters).subscribe();
    const request = http.expectOne((item) => item.url.endsWith('/attendance/export'));
    expect(request.request.responseType).toBe('blob');
    expect(request.request.params.has('page')).toBe(false);
    request.flush(new Blob(['test']), { headers: { 'Content-Disposition': 'attachment; filename="attendance.csv"' } });
  });

  it('preserves approved attendance when a manual update is accepted for approval', () => {
    service.updateAttendance('attendance-1', { manualUpdateReason: 'Employee supplied evidence' }).subscribe((result) => {
      expect(result.status).toBe(202);
      expect(result.message).toBe('Attendance correction submitted and is waiting for approval.');
      expect(result.data.status).toBe('Absent');
    });
    const request = http.expectOne(`${environment.apiBaseUrl}/attendance/attendance-1`);
    expect(request.request.method).toBe('PATCH');
    request.flush({ success: true, data: { _id: 'attendance-1', status: 'Absent' } }, { status: 202, statusText: 'Accepted' });
  });

  it('loads mine corrections and keeps request code separate from the resource id', () => {
    service.getCorrectionRequests({ scope: 'mine', search: '', status: '', page: 1, limit: 50 }).subscribe((result) => {
      expect(result.requests[0].id).toBe('correction-object-id');
      expect(result.requests[0].requestCode).toBe('ACR-2026-0042');
    });
    const request = http.expectOne((item) => item.url.endsWith('/attendance/corrections'));
    expect(request.request.params.get('scope')).toBe('mine');
    request.flush({ success: true, data: [{ _id: 'correction-object-id', requestCode: 'ACR-2026-0042', status: 'Pending' }] });
  });

  it('uses the correction workflow action endpoints', () => {
    service.approveCorrectionRequest('correction-1', 'Verified').subscribe();
    const approve = http.expectOne(`${environment.apiBaseUrl}/attendance/corrections/correction-1/approve`);
    expect(approve.request.body).toEqual({ comment: 'Verified' });
    approve.flush({ success: true, data: { _id: 'correction-1', status: 'Approved' } });

    service.rejectCorrectionRequest('correction-2', 'Times do not match').subscribe();
    const reject = http.expectOne(`${environment.apiBaseUrl}/attendance/corrections/correction-2/reject`);
    expect(reject.request.body).toEqual({ comment: 'Times do not match' });
    reject.flush({ success: true, data: { _id: 'correction-2', status: 'Rejected' } });

    service.cancelCorrectionRequest('correction-3').subscribe();
    const cancel = http.expectOne(`${environment.apiBaseUrl}/attendance/corrections/correction-3/cancel`);
    expect(cancel.request.body).toEqual({});
    cancel.flush({ success: true, data: { _id: 'correction-3', status: 'Cancelled' } });
  });
});
