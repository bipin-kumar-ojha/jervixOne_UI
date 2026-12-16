export type SupportPriority = 'low' | 'medium' | 'high' | 'critical';
export type SupportTicketStatus = 'open' | 'assigned' | 'in_progress' | 'waiting_on_requester' | 'waiting_on_support' | 'resolved' | 'closed' | 'reopened' | 'cancelled';
export type SlaStatus = 'remaining' | 'due_soon' | 'breached' | 'met' | 'missed';
export type CommentType = 'public_comment' | 'internal_note';
export type ActivityVisibility = 'public' | 'internal';

export interface SelectOption<T extends string = string> { value: T; label: string; }
export interface NamedEntity { id: string; _id?: string; name: string; city?: string; email?: string; }

export interface IncidentOption {
  id: string; _id?: string; name: string; description: string; code: string;
  departmentId?: string | null; departmentName?: string; defaultAssigneeId?: string | null;
  defaultPriority: SupportPriority; slaMinutes: number; icon?: string; color?: string;
  isActive: boolean; employeeVisible?: boolean; displayOrder: number; activeTickets?: number;
  createdAt?: string; updatedAt?: string;
}

export interface TicketCapabilities {
  canEdit: boolean; canAssign: boolean; canChangeStatus: boolean; canComment: boolean;
  canAddInternalNote: boolean; canEditSla: boolean; canDelete: boolean;
}

export interface SupportAttachment {
  _id: string; id?: string; ticketId: string; commentId?: string | null; originalName: string;
  mimeType: string; size: number; uploadedBy: string; createdAt: string;
}

export interface SupportActivity {
  _id: string; id?: string; ticketId: string; actorId?: string | null;
  actorSnapshot?: { name?: string; email?: string }; action: string; message: string;
  metadata?: { from?: unknown; to?: unknown; reason?: string; relatedEntityId?: string };
  visibility: ActivityVisibility; createdAt: string;
}

export interface SupportComment {
  _id: string; id?: string; ticketId: string; authorId: string;
  authorSnapshot: { name: string; email?: string }; type: CommentType; body: string;
  attachmentIds: string[]; isEdited: boolean; editedAt: string | null;
  createdAt: string; updatedAt: string;
}

export interface TicketListItem {
  id: string; _id?: string; ticketNumber: string; subject: string; description?: string;
  status: SupportTicketStatus; priority: SupportPriority;
  incidentOption: { id: string; name: string; description?: string; icon?: string; color?: string; slaMinutes?: number };
  raisedBy: { id: string; name: string; email?: string; employeeCode?: string };
  assignedTo: { id: string; name: string; email?: string } | null;
  department: { id: string; name: string } | null;
  location: { id: string; name: string; city?: string } | null;
  device?: string; dueAt: string; slaStatus: SlaStatus; remainingMinutes: number;
  elapsedMinutes?: number; progressPercent?: number; isSlaBreached?: boolean;
  resolvedWithinSla?: boolean | null; resolvedAt: string | null; resolutionMinutes: number | null;
  resolutionSummary?: string; lastActivityAt: string; createdAt: string; updatedAt: string;
}

export interface TicketDetail extends TicketListItem {
  watchers?: string[]; attachments: SupportAttachment[]; activity: SupportActivity[];
  allowedTransitions: SupportTicketStatus[]; capabilities: TicketCapabilities;
  sla: {
    minutes: number; startedAt: string; dueAt: string; slaStatus?: SlaStatus; status?: SlaStatus;
    remainingMinutes: number; elapsedMinutes: number; progressPercent: number;
    isSlaBreached: boolean; resolvedWithinSla: boolean | null;
    override?: { isOverridden: boolean; previousDueAt: string; newDueAt: string; reason: string; changedById: string; changedAt: string } | null;
  };
}

export interface SupportSummary {
  totalTickets: number; createdThisMonth: number; openTickets: number; assignedTickets: number;
  inProgressTickets: number; waitingTickets: number; resolvedTickets: number; closedTickets: number;
  dueToday: number; overdueTickets: number; slaCompliancePercent: number;
  averageFirstResponseMinutes: number; averageResolutionMinutes: number; averageResolutionDisplay: string;
}

export interface SupportMeta {
  statuses: SelectOption<SupportTicketStatus>[]; priorities: SelectOption<SupportPriority>[];
  incidentOptions: IncidentOption[]; locations: NamedEntity[]; departments: NamedEntity[];
  supportAgents: NamedEntity[]; defaults: { priority: SupportPriority; status: SupportTicketStatus };
  attachment: { maximumFileSize: number; maximumFiles: number; allowedTypes: string[] };
  permissions?: Record<string, boolean>;
}

export interface TicketFilters {
  search: string; status: string; priority: string; incidentOptionId: string; departmentId: string;
  locationId: string; assignedToId: string; scope: 'mine' | 'assigned' | 'all';
  slaStatus: string; from: string; to: string; page: number; limit: number;
  sort: 'createdAt' | 'updatedAt' | 'dueAt' | 'priority' | 'ticketNumber' | 'lastActivityAt';
  order: 'asc' | 'desc';
}

export interface IncidentOptionFilters {
  search: string; departmentId: string; priority: string; status: 'active' | 'inactive' | 'all';
  page: number; limit: number; sort: 'name' | 'displayOrder' | 'createdAt' | 'updatedAt'; order: 'asc' | 'desc';
}

export interface ApiEnvelope<T> { success: boolean; message?: string; data: T; }
export interface PaginatedResponse<T> extends ApiEnvelope<T[]> {
  pagination: { page: number; limit: number; total: number; totalPages: number };
}
export interface MutationResponse<T> extends ApiEnvelope<T> {}

export interface CreateTicketPayload {
  incidentOptionId: string; subject: string; description: string; priority?: SupportPriority | '';
  locationId?: string; device?: string;
}

export interface IncidentOptionPayload {
  name: string; description: string; code: string; departmentId?: string;
  defaultAssigneeId?: string; defaultPriority: SupportPriority; slaMinutes: number;
  icon?: string; color?: string; isActive: boolean; employeeVisible: boolean; displayOrder: number;
}
