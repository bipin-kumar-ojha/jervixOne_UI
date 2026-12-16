import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, debounceTime, finalize, forkJoin, takeUntil, timeout } from 'rxjs';
import { PermissionService } from '../../../core/services/permission.service';
import { AlertService } from '../../../core/services/alert.service';
import {
  CommentType, IncidentOption, IncidentOptionFilters, IncidentOptionPayload, SupportActivity,
  SupportComment, SupportMeta, SupportPriority, SupportSummary, SupportTicketStatus,
  TicketDetail, TicketFilters, TicketListItem,
} from './support-tickets.model';
import { SupportTicketsService } from './support-tickets.service';

type Dialog = '' | 'raise' | 'edit' | 'assign' | 'status' | 'sla' | 'incident' | 'delete-ticket' | 'delete-incident';

@Component({
  selector: 'app-support-tickets',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './support-tickets.html',
  styleUrl: './support-tickets.scss',
})
export class SupportTickets implements OnInit, OnDestroy {
  private readonly service = inject(SupportTicketsService);
  private readonly permissions = inject(PermissionService);
  private readonly alerts = inject(AlertService);
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyed$ = new Subject<void>();
  private readonly search$ = new Subject<string>();
  private ticketRequestId = 0;

  activeView: 'tickets' | 'incident-options' = 'tickets';
  dialog: Dialog = '';
  loading = true;
  loadingDetail = false;
  loadingOptions = false;
  saving = false;
  exporting = false;
  error = '';
  notice = '';
  fieldErrors: Record<string, string> = {};

  meta: SupportMeta | null = null;
  summary: SupportSummary | null = null;
  tickets: TicketListItem[] = [];
  selectedTicket: TicketDetail | null = null;
  comments: SupportComment[] = [];
  activity: SupportActivity[] = [];
  incidentOptions: IncidentOption[] = [];
  editingIncident: IncidentOption | null = null;
  deleteIncidentTarget: IncidentOption | null = null;
  selectedFiles: File[] = [];
  commentFiles: File[] = [];
  attachmentFiles: File[] = [];

  pagination = { page: 1, limit: 20, total: 0, totalPages: 0 };
  optionPagination = { page: 1, limit: 20, total: 0, totalPages: 0 };
  filters: TicketFilters = {
    search: '', status: '', priority: '', incidentOptionId: '', departmentId: '',
    locationId: '', assignedToId: '', scope: 'mine', slaStatus: '', from: '', to: '',
    page: 1, limit: 20, sort: 'lastActivityAt', order: 'desc',
  };
  optionFilters: IncidentOptionFilters = {
    search: '', departmentId: '', priority: '', status: 'all', page: 1, limit: 20,
    sort: 'displayOrder', order: 'asc',
  };

  readonly ticketForm = this.fb.nonNullable.group({
    incidentOptionId: ['', Validators.required],
    subject: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
    description: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(5000)]],
    priority: ['' as SupportPriority | ''],
    locationId: [''],
    device: ['', Validators.maxLength(200)],
  });
  readonly assignForm = this.fb.group({
    assignedToId: this.fb.control<string | null>(null),
    reason: ['', Validators.maxLength(500)],
  });
  readonly editForm = this.fb.nonNullable.group({
    subject: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
    description: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(5000)]],
    priority: ['medium' as SupportPriority, Validators.required],
    locationId: [''],
    device: ['', Validators.maxLength(200)],
  });
  readonly statusForm = this.fb.nonNullable.group({
    status: ['' as SupportTicketStatus, Validators.required],
    reason: ['', [Validators.required, Validators.maxLength(1000)]],
    resolutionSummary: ['', Validators.maxLength(2000)],
  });
  readonly slaForm = this.fb.nonNullable.group({
    method: ['duration' as 'duration' | 'deadline'],
    slaMinutes: [240, [Validators.min(1), Validators.max(525600)]],
    dueAt: [''],
    reason: ['', [Validators.required, Validators.maxLength(1000)]],
  });
  readonly commentForm = this.fb.nonNullable.group({
    type: ['public_comment' as CommentType],
    body: ['', [Validators.required, Validators.maxLength(5000)]],
  });
  readonly incidentForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    description: ['', Validators.maxLength(500)],
    code: ['', [Validators.required, Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)]],
    departmentId: [''],
    defaultAssigneeId: [''],
    defaultPriority: ['medium' as SupportPriority, Validators.required],
    slaMinutes: [240, [Validators.required, Validators.min(1)]],
    color: ['#3B66ED', Validators.pattern(/^#[0-9A-Fa-f]{6}$/)],
    isActive: [true],
    employeeVisible: [true],
    displayOrder: [0, [Validators.required, Validators.min(0)]],
  });

  can(key: string): boolean { return this.permissions.has(key); }
  canTicket(permission: string, capability: keyof NonNullable<TicketDetail['capabilities']>): boolean {
    return this.can(permission) && !!this.selectedTicket?.capabilities?.[capability];
  }

  ngOnInit(): void {
    if (!this.can('supportTickets.view') && !this.can('supportTickets.create')) {
      this.loading = false;
      this.error = 'You do not have permission to access Support Tickets.';
      return;
    }
    this.filters.scope = this.can('supportTickets.view_all') ? 'all' : 'mine';
    this.search$.pipe(debounceTime(350), takeUntil(this.destroyed$)).subscribe((value) => {
      this.filters.search = value.trim();
      this.filters.page = 1;
      this.loadTicketsAndSummary();
    });
    this.loadMeta();
    if (this.can('supportTickets.view')) this.loadTicketsAndSummary();
    else this.loading = false;
  }

  ngOnDestroy(): void {
    this.destroyed$.next();
    this.destroyed$.complete();
  }

  loadMeta(refresh = false): void {
    this.service.meta(refresh).pipe(
      timeout(15000), finalize(() => this.cdr.markForCheck()), takeUntil(this.destroyed$),
    ).subscribe({
      next: (meta) => {
        this.meta = meta;
        if (!this.ticketForm.controls.priority.value) this.ticketForm.controls.priority.setValue(meta.defaults.priority);
      },
      error: (e: HttpErrorResponse) => this.error = this.errorMessage(e, 'Support form options could not be loaded.'),
    });
  }

  loadTicketsAndSummary(): void {
    const requestId = ++this.ticketRequestId;
    this.loading = true;
    this.error = '';
    forkJoin({
      tickets: this.service.tickets(this.filters),
      summary: this.service.summary(this.filters),
    }).pipe(
      timeout(20000),
      finalize(() => {
        if (requestId === this.ticketRequestId) this.loading = false;
        this.cdr.markForCheck();
      }),
      takeUntil(this.destroyed$),
    ).subscribe({
      next: ({ tickets, summary }) => {
        if (requestId !== this.ticketRequestId) return;
        this.tickets = tickets.data;
        this.pagination = tickets.pagination;
        this.summary = summary;
        const selectedId = this.selectedTicket?.id;
        const nextSelection = tickets.data.find((item) => item.id === selectedId) || tickets.data[0];
        if (nextSelection) this.selectTicket(nextSelection.id);
        else {
          this.selectedTicket = null;
          this.comments = [];
          this.activity = [];
        }
      },
      error: (e: HttpErrorResponse) => {
        if (requestId !== this.ticketRequestId) return;
        this.tickets = [];
        this.summary = null;
        this.error = this.errorMessage(e, 'Support tickets could not be loaded.');
      },
    });
  }

  selectTicket(id: string): void {
    this.loadingDetail = true;
    this.service.ticket(id).pipe(
      timeout(15000),
      finalize(() => { this.loadingDetail = false; this.cdr.markForCheck(); }),
      takeUntil(this.destroyed$),
    ).subscribe({
      next: (ticket) => {
        this.selectedTicket = ticket;
        this.loadConversation(ticket.id);
      },
      error: (e: HttpErrorResponse) => {
        this.selectedTicket = null;
        this.error = e.status === 404 ? 'Ticket not found or no longer available.' : this.errorMessage(e, 'Ticket details could not be loaded.');
      },
    });
  }

  loadConversation(id = this.selectedTicket?.id): void {
    if (!id) return;
    const internal = this.can('supportTickets.internal_note');
    forkJoin({
      comments: this.service.comments(id, internal),
      activity: this.service.activity(id, internal),
    }).pipe(finalize(() => this.cdr.markForCheck()), takeUntil(this.destroyed$)).subscribe({
      next: ({ comments, activity }) => { this.comments = comments; this.activity = activity; },
      error: () => { this.comments = []; this.activity = this.selectedTicket?.activity || []; },
    });
  }

  setFilter(field: keyof TicketFilters, value: string): void {
    (this.filters as unknown as Record<string, string | number>)[field] = value;
    this.filters.page = 1;
    this.loadTicketsAndSummary();
  }
  search(value: string): void { this.search$.next(value); }
  clearFilters(): void {
    const scope = this.can('supportTickets.view_all') ? 'all' : 'mine';
    this.filters = { ...this.filters, search: '', status: '', priority: '', incidentOptionId: '', departmentId: '', locationId: '', assignedToId: '', scope, slaStatus: '', from: '', to: '', page: 1 };
    this.loadTicketsAndSummary();
  }
  page(offset: number): void {
    const next = this.filters.page + offset;
    if (next < 1 || next > this.pagination.totalPages) return;
    this.filters.page = next;
    this.loadTicketsAndSummary();
  }

  setView(view: 'tickets' | 'incident-options'): void {
    if (view === 'incident-options' && !this.can('supportTickets.manage_incident_options')) return;
    this.activeView = view;
    if (view === 'incident-options') this.loadIncidentOptions();
  }

  openRaise(): void {
    if (!this.can('supportTickets.create')) return;
    this.fieldErrors = {};
    this.selectedFiles = [];
    this.ticketForm.reset({
      incidentOptionId: '', subject: '', description: '',
      priority: this.meta?.defaults.priority || 'medium', locationId: '', device: '',
    });
    this.dialog = 'raise';
  }

  submitTicket(): void {
    this.fieldErrors = {};
    if (this.ticketForm.invalid) { this.ticketForm.markAllAsTouched(); return; }
    if (!this.validateFiles(this.selectedFiles)) return;
    this.saving = true;
    const raw = this.ticketForm.getRawValue();
    this.service.createTicket({
      ...raw, subject: raw.subject.trim(), description: raw.description.trim(), device: raw.device.trim(),
    }, this.selectedFiles).pipe(
      finalize(() => { this.saving = false; this.cdr.markForCheck(); }),
      takeUntil(this.destroyed$),
    ).subscribe({
      next: (res) => {
        this.notice = res.message || 'Support ticket raised successfully.';
        this.dialog = '';
        this.loadTicketsAndSummary();
        if (res.data?.id) this.selectTicket(res.data.id);
      },
      error: (e: HttpErrorResponse) => this.applyApiErrors(e, 'Ticket could not be created.'),
    });
  }

  openAssign(): void {
    if (!this.selectedTicket) return;
    this.assignForm.reset({ assignedToId: this.selectedTicket.assignedTo?.id || null, reason: '' });
    this.dialog = 'assign';
  }

  openEdit(): void {
    if (!this.selectedTicket) return;
    this.editForm.reset({
      subject: this.selectedTicket.subject,
      description: this.selectedTicket.description || '',
      priority: this.selectedTicket.priority,
      locationId: this.selectedTicket.location?.id || '',
      device: this.selectedTicket.device || '',
    });
    this.dialog = 'edit';
  }
  submitEdit(): void {
    if (!this.selectedTicket || this.editForm.invalid) { this.editForm.markAllAsTouched(); return; }
    const raw = this.editForm.getRawValue();
    this.runTicketMutation(this.service.updateTicket(this.selectedTicket.id, {
      ...raw, subject: raw.subject.trim(), description: raw.description.trim(), device: raw.device.trim(),
    }), 'Ticket updated.');
  }
  submitAssign(): void {
    if (!this.selectedTicket || this.assignForm.invalid) return;
    const { assignedToId, reason } = this.assignForm.getRawValue();
    this.runTicketMutation(this.service.assign(this.selectedTicket.id, assignedToId || null, reason || ''), 'Ticket assignment updated.');
  }

  openStatus(): void {
    const next = this.selectedTicket?.allowedTransitions?.[0];
    if (!next) return;
    this.statusForm.reset({ status: next, reason: '', resolutionSummary: '' });
    this.dialog = 'status';
  }
  submitStatus(): void {
    if (!this.selectedTicket || this.statusForm.invalid) { this.statusForm.markAllAsTouched(); return; }
    const raw = this.statusForm.getRawValue();
    this.runTicketMutation(this.service.changeStatus(this.selectedTicket.id, raw.status, raw.reason.trim(), raw.resolutionSummary.trim()), 'Ticket status updated.');
  }

  async submitReopen(): Promise<void> {
    if (!this.selectedTicket) return;
    const reason = await this.alerts.prompt('Reopen ticket?', 'Explain why this ticket needs to be reopened.');
    if (!reason) return;
    this.runTicketMutation(this.service.reopen(this.selectedTicket.id, reason), 'Ticket reopened.');
  }

  openSla(): void {
    if (!this.selectedTicket) return;
    this.slaForm.reset({ method: 'duration', slaMinutes: this.selectedTicket.sla?.minutes || 240, dueAt: '', reason: '' });
    this.dialog = 'sla';
  }
  submitSla(): void {
    if (!this.selectedTicket || this.slaForm.invalid) { this.slaForm.markAllAsTouched(); return; }
    const raw = this.slaForm.getRawValue();
    if (raw.method === 'deadline' && !raw.dueAt) {
      this.fieldErrors['dueAt'] = 'Select a deadline.';
      return;
    }
    const payload = raw.method === 'deadline'
      ? { dueAt: new Date(raw.dueAt).toISOString(), reason: raw.reason.trim() }
      : { slaMinutes: Number(raw.slaMinutes), reason: raw.reason.trim() };
    this.runTicketMutation(this.service.updateSla(this.selectedTicket.id, payload), 'SLA timeline updated.');
  }

  submitComment(): void {
    if (!this.selectedTicket || this.commentForm.invalid) { this.commentForm.markAllAsTouched(); return; }
    if (!this.validateFiles(this.commentFiles)) return;
    const raw = this.commentForm.getRawValue();
    this.saving = true;
    this.service.addComment(this.selectedTicket.id, raw.type, raw.body.trim(), this.commentFiles).pipe(
      finalize(() => { this.saving = false; this.cdr.markForCheck(); }),
      takeUntil(this.destroyed$),
    ).subscribe({
      next: (res) => {
        this.notice = res.message || 'Comment added.';
        this.commentForm.controls.body.setValue('');
        this.commentFiles = [];
        this.refreshSelected();
      },
      error: (e: HttpErrorResponse) => this.applyApiErrors(e, 'Comment could not be added.'),
    });
  }

  async editComment(comment: SupportComment): Promise<void> {
    if (!this.selectedTicket || !this.ownsComment(comment)) return;
    const body = await this.alerts.prompt('Edit comment', 'Update your comment below.', comment.body);
    if (!body || body === comment.body) return;
    this.service.updateComment(this.selectedTicket.id, comment.id || comment._id, body).subscribe({
      next: (res) => { this.notice = res.message || 'Comment updated.'; this.loadConversation(); },
      error: (e: HttpErrorResponse) => this.error = this.errorMessage(e, 'Comment could not be updated.'),
    });
  }
  async deleteComment(comment: SupportComment): Promise<void> {
    if (!this.selectedTicket || !this.ownsComment(comment)) return;
    if (!await this.alerts.confirm('Delete comment?', 'This comment will be removed from the conversation.', 'Delete')) return;
    this.service.deleteComment(this.selectedTicket.id, comment.id || comment._id).subscribe({
      next: (res) => { this.notice = res.message || 'Comment deleted.'; this.refreshSelected(); },
      error: (e: HttpErrorResponse) => this.error = this.errorMessage(e, 'Comment could not be deleted.'),
    });
  }
  ownsComment(comment: SupportComment): boolean {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}') as { id?: string; _id?: string };
      return comment.authorId === (user.id || user._id);
    } catch {
      return false;
    }
  }

  uploadAttachments(): void {
    if (!this.selectedTicket || !this.attachmentFiles.length || !this.validateFiles(this.attachmentFiles)) return;
    this.saving = true;
    this.service.addAttachments(this.selectedTicket.id, this.attachmentFiles).pipe(
      finalize(() => { this.saving = false; this.cdr.markForCheck(); }),
      takeUntil(this.destroyed$),
    ).subscribe({
      next: (res) => { this.notice = res.message || 'Attachments uploaded.'; this.attachmentFiles = []; this.refreshSelected(); },
      error: (e: HttpErrorResponse) => this.error = this.errorMessage(e, 'Attachments could not be uploaded.'),
    });
  }

  downloadAttachment(attachment: { _id: string; id?: string; originalName: string }): void {
    if (!this.selectedTicket) return;
    this.service.downloadAttachment(this.selectedTicket.id, attachment.id || attachment._id).subscribe({
      next: (response) => this.downloadBlob(response.body, attachment.originalName),
      error: (e: HttpErrorResponse) => this.error = this.errorMessage(e, 'Attachment could not be downloaded.'),
    });
  }

  async removeAttachment(attachment: { _id: string; id?: string }): Promise<void> {
    if (!this.selectedTicket) return;
    if (!await this.alerts.confirm('Delete attachment?', 'This file will no longer be available from the ticket.', 'Delete')) return;
    this.service.deleteAttachment(this.selectedTicket.id, attachment.id || attachment._id).subscribe({
      next: (res) => { this.notice = res.message || 'Attachment deleted.'; this.refreshSelected(); },
      error: (e: HttpErrorResponse) => this.error = this.errorMessage(e, 'Attachment could not be deleted.'),
    });
  }

  exportCsv(): void {
    this.exporting = true;
    this.service.exportTickets(this.filters).pipe(finalize(() => { this.exporting = false; this.cdr.markForCheck(); })).subscribe({
      next: (response) => this.downloadBlob(response.body, 'support-tickets.csv'),
      error: (e: HttpErrorResponse) => this.error = this.errorMessage(e, 'Support ticket export failed.'),
    });
  }

  loadIncidentOptions(): void {
    this.loadingOptions = true;
    this.service.incidentOptions(this.optionFilters).pipe(
      finalize(() => { this.loadingOptions = false; this.cdr.markForCheck(); }),
      takeUntil(this.destroyed$),
    ).subscribe({
      next: (res) => { this.incidentOptions = res.data; this.optionPagination = res.pagination; },
      error: (e: HttpErrorResponse) => this.error = this.errorMessage(e, 'Incident options could not be loaded.'),
    });
  }
  setOptionFilter(field: keyof IncidentOptionFilters, value: string): void {
    (this.optionFilters as unknown as Record<string, string | number>)[field] = value;
    this.optionFilters.page = 1;
    this.loadIncidentOptions();
  }
  optionPage(offset: number): void {
    const next = this.optionFilters.page + offset;
    if (next < 1 || next > this.optionPagination.totalPages) return;
    this.optionFilters.page = next;
    this.loadIncidentOptions();
  }

  openIncident(option: IncidentOption | null = null): void {
    this.editingIncident = option;
    this.fieldErrors = {};
    this.incidentForm.reset(option ? {
      name: option.name, description: option.description, code: option.code,
      departmentId: option.departmentId || '', defaultAssigneeId: option.defaultAssigneeId || '',
      defaultPriority: option.defaultPriority, slaMinutes: option.slaMinutes, color: option.color || '#3B66ED',
      isActive: option.isActive, employeeVisible: option.employeeVisible ?? true, displayOrder: option.displayOrder,
    } : {
      name: '', description: '', code: '', departmentId: '', defaultAssigneeId: '',
      defaultPriority: 'medium', slaMinutes: 240, color: '#3B66ED',
      isActive: true, employeeVisible: true, displayOrder: 0,
    });
    this.dialog = 'incident';
  }
  slugIncidentName(): void {
    if (this.editingIncident || this.incidentForm.controls.code.dirty) return;
    const slug = this.incidentForm.controls.name.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    this.incidentForm.controls.code.setValue(slug);
  }
  submitIncident(): void {
    this.fieldErrors = {};
    if (this.incidentForm.invalid) { this.incidentForm.markAllAsTouched(); return; }
    const raw = this.incidentForm.getRawValue();
    const payload: IncidentOptionPayload = {
      name: raw.name.trim(),
      description: raw.description.trim(),
      code: raw.code.trim(),
      defaultPriority: raw.defaultPriority,
      slaMinutes: Number(raw.slaMinutes),
      color: raw.color,
      isActive: raw.isActive,
      employeeVisible: raw.employeeVisible,
      displayOrder: Number(raw.displayOrder),
      ...(this.validOptionalId(raw.departmentId) ? { departmentId: raw.departmentId } : {}),
      ...(this.validOptionalId(raw.defaultAssigneeId) ? { defaultAssigneeId: raw.defaultAssigneeId } : {}),
    };
    const request = this.editingIncident
      ? this.service.updateIncidentOption(this.editingIncident.id, payload)
      : this.service.createIncidentOption(payload);
    this.saving = true;
    request.pipe(finalize(() => { this.saving = false; this.cdr.markForCheck(); })).subscribe({
      next: (res) => {
        this.notice = res.message || `Incident option ${this.editingIncident ? 'updated' : 'created'}.`;
        this.dialog = '';
        this.loadIncidentOptions();
        this.loadMeta(true);
      },
      error: (e: HttpErrorResponse) => this.applyApiErrors(e, e.status === 409 ? 'An incident option with this code already exists.' : 'Incident option could not be saved.'),
    });
  }
  toggleIncident(option: IncidentOption): void {
    this.service.setIncidentOptionStatus(option.id, !option.isActive).subscribe({
      next: (res) => { this.notice = res.message || 'Incident option status updated.'; this.loadIncidentOptions(); this.loadMeta(true); },
      error: (e: HttpErrorResponse) => this.error = this.errorMessage(e, 'Incident option status could not be updated.'),
    });
  }
  moveIncident(option: IncidentOption, offset: number): void {
    const index = this.incidentOptions.findIndex((item) => item.id === option.id);
    const targetIndex = index + offset;
    if (index < 0 || targetIndex < 0 || targetIndex >= this.incidentOptions.length) return;
    const reordered = [...this.incidentOptions];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    const items = reordered.map((item, position) => ({ id: item.id, displayOrder: position + 1 }));
    this.service.reorderIncidentOptions(items).subscribe({
      next: (res) => { this.notice = res.message || 'Incident option order updated.'; this.loadIncidentOptions(); this.loadMeta(true); },
      error: (e: HttpErrorResponse) => this.error = this.errorMessage(e, 'Incident options could not be reordered.'),
    });
  }
  confirmDeleteIncident(option: IncidentOption): void { this.deleteIncidentTarget = option; this.dialog = 'delete-incident'; }
  deleteIncident(): void {
    if (!this.deleteIncidentTarget) return;
    this.saving = true;
    this.service.deleteIncidentOption(this.deleteIncidentTarget.id).pipe(finalize(() => { this.saving = false; this.cdr.markForCheck(); })).subscribe({
      next: (res) => { this.notice = res.message || 'Incident option deleted.'; this.dialog = ''; this.deleteIncidentTarget = null; this.loadIncidentOptions(); this.loadMeta(true); },
      error: (e: HttpErrorResponse) => this.error = this.errorMessage(e, 'Incident option could not be deleted.'),
    });
  }
  deleteTicket(): void {
    if (!this.selectedTicket) return;
    this.saving = true;
    this.service.deleteTicket(this.selectedTicket.id).pipe(finalize(() => { this.saving = false; this.cdr.markForCheck(); })).subscribe({
      next: (res) => { this.notice = res.message || 'Ticket deleted.'; this.dialog = ''; this.selectedTicket = null; this.loadTicketsAndSummary(); },
      error: (e: HttpErrorResponse) => this.error = this.errorMessage(e, 'Ticket could not be deleted.'),
    });
  }

  chooseFiles(event: Event, target: 'ticket' | 'comment' | 'attachment'): void {
    const files = Array.from((event.target as HTMLInputElement).files || []);
    if (target === 'ticket') this.selectedFiles = files;
    else if (target === 'comment') this.commentFiles = files;
    else this.attachmentFiles = files;
    this.validateFiles(files);
    (event.target as HTMLInputElement).value = '';
  }
  removeFile(target: 'ticket' | 'comment' | 'attachment', index: number): void {
    if (target === 'ticket') this.selectedFiles = this.selectedFiles.filter((_, i) => i !== index);
    else if (target === 'comment') this.commentFiles = this.commentFiles.filter((_, i) => i !== index);
    else this.attachmentFiles = this.attachmentFiles.filter((_, i) => i !== index);
  }

  statusLabel(value: string): string { return this.meta?.statuses.find((item) => item.value === value)?.label || this.humanize(value); }
  priorityLabel(value: string): string { return this.meta?.priorities.find((item) => item.value === value)?.label || this.humanize(value); }
  formatMinutes(value: number | null | undefined): string {
    if (value === null || value === undefined) return '—';
    const absolute = Math.max(0, Math.round(value));
    const days = Math.floor(absolute / 1440), hours = Math.floor((absolute % 1440) / 60), minutes = absolute % 60;
    return [days ? `${days}d` : '', hours ? `${hours}h` : '', minutes || (!days && !hours) ? `${minutes}m` : ''].filter(Boolean).join(' ');
  }
  formatDate(value: string | null | undefined): string {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }
  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }
  incidentById(id: string): IncidentOption | undefined { return this.meta?.incidentOptions.find((item) => item.id === id); }
  closeDialog(): void { if (!this.saving) { this.dialog = ''; this.fieldErrors = {}; } }

  private refreshSelected(): void {
    if (this.selectedTicket) this.selectTicket(this.selectedTicket.id);
    this.loadTicketsAndSummary();
  }
  private runTicketMutation(request: ReturnType<SupportTicketsService['assign']>, fallback: string): void {
    this.saving = true;
    request.pipe(finalize(() => { this.saving = false; this.cdr.markForCheck(); })).subscribe({
      next: (res) => { this.notice = res.message || fallback; this.dialog = ''; this.refreshSelected(); },
      error: (e: HttpErrorResponse) => this.applyApiErrors(e, e.status === 409 ? 'The ticket changed or this action is no longer valid. Refresh and try again.' : fallback),
    });
  }
  private validateFiles(files: File[]): boolean {
    this.fieldErrors['files'] = '';
    const config = this.meta?.attachment || { maximumFileSize: 10 * 1024 * 1024, maximumFiles: 5, allowedTypes: [] };
    if (files.length > config.maximumFiles) {
      this.fieldErrors['files'] = `Select no more than ${config.maximumFiles} files.`;
      return false;
    }
    const oversized = files.find((file) => file.size > config.maximumFileSize);
    if (oversized) {
      this.fieldErrors['files'] = `${oversized.name} exceeds the ${this.formatSize(config.maximumFileSize)} limit.`;
      return false;
    }
    if (config.allowedTypes?.length) {
      const invalid = files.find((file) => !config.allowedTypes.includes(file.type) && !config.allowedTypes.some((type) => file.name.toLowerCase().endsWith(type.startsWith('.') ? type.toLowerCase() : `.${type.toLowerCase()}`)));
      if (invalid) {
        this.fieldErrors['files'] = `${invalid.name} is not an allowed file type.`;
        return false;
      }
    }
    return true;
  }
  private applyApiErrors(error: HttpErrorResponse, fallback: string): void {
    this.fieldErrors = {};
    if (Array.isArray(error.error?.errors)) {
      error.error.errors.forEach((item: { field?: string; message?: string }) => {
        if (item.field && item.message) this.fieldErrors[item.field] = item.message;
      });
    }
    this.error = this.errorMessage(error, fallback);
  }
  private errorMessage(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 403) return error.error?.message || 'You do not have permission to perform this action.';
    if (error.status === 404) return error.error?.message || 'The requested support resource is unavailable.';
    if (error.status === 413) return error.error?.message || 'One or more attachments are too large.';
    return error.error?.message || fallback;
  }
  private downloadBlob(blob: Blob | null, filename: string): void {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }
  private humanize(value: string): string {
    return value.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
  }
  private validOptionalId(value: string | null | undefined): value is string {
    return !!value && !['undefined', 'null'].includes(value.trim().toLowerCase());
  }
}
