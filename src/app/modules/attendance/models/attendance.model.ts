export type WorkMode = 'Office' | 'Work From Home' | 'Remote' | 'Client Location';
export type AttendanceStatus =
  | 'Present'
  | 'Absent'
  | 'Late'
  | 'Half Day'
  | 'On Leave'
  | 'Weekly Off'
  | 'Holiday'
  | 'Missing Checkout';
export type PunctualityStatus = 'On Time' | 'Late' | 'Not Applicable';
export type AttendanceState = 'not-checked-in' | 'working' | 'on-break' | 'checked-out';
export type CorrectionStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
export type CorrectionType =
  | 'Missing Check-in'
  | 'Missing Checkout'
  | 'Incorrect Check-in'
  | 'Incorrect Checkout'
  | 'Incorrect Work Mode'
  | 'Incorrect Break Duration'
  | 'Other';

export interface AttendanceBreak {
  id: string;
  startedAt: string;
  endedAt: string | null;
  durationMinutes: number;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  team: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  breakMinutes: number;
  workingMinutes: number;
  workMode: WorkMode;
  status: AttendanceStatus;
  punctuality: PunctualityStatus;
  breaks: AttendanceBreak[];
  notes: string;
  device: string;
  ipAddress: string;
  isManualUpdate: boolean;
  updatedBy: string;
  pendingCorrection: AttendanceCorrectionRequest | null;
  activityHistory?: AttendanceActivity[];
}

export interface AttendanceActivity {
  action: string;
  timestamp: string;
  performedBy: string;
  description: string;
}

export interface AttendanceSummary {
  totalEmployees: number;
  presentToday: number;
  absentToday: number;
  lateToday: number;
  onLeave: number;
  workingRemotely: number;
}

export interface MyAttendance {
  employeeName: string;
  date: string;
  state: AttendanceState;
  checkIn: string | null;
  checkOut: string | null;
  workMode: WorkMode;
  status: AttendanceStatus | 'Not Checked In';
  breaks: AttendanceBreak[];
  note: string;
  breakMinutes: number;
  workingMinutes: number;
  serverCurrentTime: string;
}

export interface AttendanceHistory {
  id: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  breakMinutes: number;
  workingMinutes: number;
  status: AttendanceStatus;
  workMode: WorkMode;
  pendingCorrection: AttendanceCorrectionRequest | null;
}

export interface MonthlyAttendanceDay {
  date: string;
  status: AttendanceStatus;
}

export interface MonthlyAttendanceSummary {
  presentDays: number;
  absentDays: number;
  leaveDays: number;
  lateCount: number;
  totalWorkingMinutes: number;
  averageWorkingMinutes: number;
}

export interface AttendancePagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface AttendanceListResult {
  records: AttendanceRecord[];
  pagination: AttendancePagination;
}

export interface AttendanceHistoryResult {
  history: AttendanceHistory[];
  calendar: MonthlyAttendanceDay[];
  summary: MonthlyAttendanceSummary;
  pagination?: AttendancePagination;
}

export interface AttendanceFilter {
  search: string;
  date: string;
  department: string;
  team: string;
  departmentId?: string;
  teamId?: string;
  status: AttendanceStatus | '';
  workMode: WorkMode | '';
  sortBy: 'employee' | 'checkIn' | 'workingHours';
  sortDirection: 'asc' | 'desc';
  page: number;
  limit: number;
}

export interface CorrectionFilter {
  scope: 'mine' | 'pending' | 'reviewed';
  search: string;
  status: CorrectionStatus | '';
  page: number;
  limit: number;
}

export interface AttendanceCorrectionRequest {
  id: string;
  requestCode: string;
  attendanceId: string;
  employeeId: string;
  employeeName: string;
  attendanceDate: string;
  type: CorrectionType;
  currentAttendance: string;
  requestedAttendance: string;
  requestedCheckIn: string | null;
  requestedCheckOut: string | null;
  requestedWorkMode: WorkMode | null;
  reason: string;
  submittedAt: string;
  status: CorrectionStatus;
  reviewer: string | null;
  reviewerComment: string;
  employeeNotes: string;
  attachmentName: string | null;
  isMine: boolean;
  currentValues?: Record<string, unknown>;
  requestedValues?: Record<string, unknown>;
  reviewedAt?: string | null;
}

export interface CreateCorrectionRequestPayload {
  attendanceDate: string;
  type: CorrectionType;
  requestedCheckIn: string | null;
  requestedCheckOut: string | null;
  requestedWorkMode: WorkMode | null;
  requestedBreakMinutes: number | null;
  requestedNotes: string | null;
  reason: string;
  attachmentId: string | null;
}

export interface AttendanceSettings {
  officeStartTime: string;
  officeEndTime: string;
  gracePeriodMinutes: number;
  fullDayRequiredMinutes: number;
  halfDayMinimumMinutes: number;
  workingDays: string[];
  weeklyOffs: string[];
  allowedWorkModes: WorkMode[];
  maximumBreakMinutes: number;
  allowCorrectionRequests: boolean;
  timezone: string;
}

export interface CheckInPayload {
  workMode: WorkMode;
  note: string;
}

export interface CheckOutPayload {
  note: string;
}

export interface UpdateAttendancePayload {
  checkInAt?: string;
  checkOutAt?: string;
  workMode?: WorkMode;
  notes?: string;
  totalBreakMinutes?: number;
  manualUpdateReason: string;
}

export interface CorrectionListResult {
  requests: AttendanceCorrectionRequest[];
  pagination: AttendancePagination;
}

export interface AttendanceActionResult<T> {
  data: T;
  message: string;
  status: number;
}
