import '@angular/compiler';
import { provideHttpClient, withNoXsrfProtection } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import { TicketFilters } from './support-tickets.model';
import { SupportTicketsService } from './support-tickets.service';

describe('SupportTicketsService', () => {
  let service: SupportTicketsService;
  let http: HttpTestingController;
  const filters: TicketFilters = {
    search: '', status: 'open', priority: '', incidentOptionId: '', departmentId: '',
    locationId: '', assignedToId: '', scope: 'mine', slaStatus: '', from: '', to: '',
    page: 1, limit: 20, sort: 'lastActivityAt', order: 'desc',
  };

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withNoXsrfProtection()), provideHttpClientTesting()],
    });
    service = TestBed.inject(SupportTicketsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads tickets with populated filters and omits empty values', () => {
    service.tickets(filters).subscribe((response) => expect(response.data).toEqual([]));

    const request = http.expectOne((candidate) =>
      candidate.url === `${environment.apiBaseUrl}/support/tickets`
    );
    expect(request.request.params.get('status')).toBe('open');
    expect(request.request.params.get('scope')).toBe('mine');
    expect(request.request.params.has('priority')).toBe(false);
    request.flush({
      success: true,
      data: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
  });

  it('uses multipart form data when ticket files are selected', () => {
    const file = Object.assign(new Blob(['image'], { type: 'image/png' }), {
      name: 'screen.png',
      lastModified: Date.now(),
    }) as File;
    service.createTicket({
      incidentOptionId: 'option-1',
      subject: 'Screen flickers',
      description: 'The laptop screen is flickering.',
    }, [file]).subscribe();

    const request = http.expectOne(`${environment.apiBaseUrl}/support/tickets`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect((request.request.body as FormData).get('files')).toBeInstanceOf(Blob);
    request.flush({ success: true, data: { id: 'ticket-1' } });
  });

  it('downloads attachments as authenticated HTTP blobs', () => {
    service.downloadAttachment('ticket-1', 'attachment-1').subscribe((response) => {
      expect(response.body).toBeInstanceOf(Blob);
    });
    const request = http.expectOne(`${environment.apiBaseUrl}/support/tickets/ticket-1/attachments/attachment-1/download`);
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['file']));
  });
});
