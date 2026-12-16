export type AttendanceSource = 'portal' | 'manual' | 'biometric_csv';
export type AttendanceChannel = 'web' | 'mobile' | 'system' | 'biometric';
export type AttendanceState = 'not_checked_in' | 'checked_in' | 'on_break' | 'checked_out';
export type AttendanceStatus = 'Present' | 'Half Day' | 'Short Hours' | 'Absent' | 'Leave' | 'Holiday' | 'Weekend' | 'Incomplete';
export type PunctualityStatus = 'On Time' | 'Late' | 'Early' | 'Not Applicable';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'not_required';
export type WorkMode = 'Work From Home' | 'Office' | 'Hybrid' | 'Field';
export type Weekday = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';

export interface AttendanceEmployee { id?: string; _id?: string; employeeId?: string; employeeCode?: string; name?: string; officialEmail?: string; department?: string | { _id?: string; name?: string; departmentName?: string }; team?: string | null; }
export interface AttendanceBreak { id?: string; _id?: string; startedAt: string; endedAt: string | null; durationMinutes: number; note?: string; }
export interface AttendanceHoliday { id?: string; name: string; date?: string; type?: string; [key: string]: unknown; }

/** Canonical Phase 1 record. Display fields at the bottom are adapter-provided compatibility conveniences. */
export interface AttendanceRecord {
  id: string; organizationId?: string; employeeId: string | AttendanceEmployee; attendanceDate: string;
  checkInAt: string | null; checkOutAt: string | null; state: AttendanceState | string;
  status: AttendanceStatus | string | null; punctualityStatus: PunctualityStatus | string | null;
  source: AttendanceSource | string | null; channel: AttendanceChannel | string | null; workMode: WorkMode | string | null;
  totalWorkingMinutes: number; totalBreakMinutes: number; lateMinutes: number; earlyExitMinutes: number; overtimeMinutes: number;
  isLate?: boolean; isEarlyExit?: boolean; isOvertime?: boolean; approvalStatus: ApprovalStatus | null;
  isManualUpdate: boolean; manualUpdateReason: string | null; importBatchId: string | null;
  checkInNote?: string | null; checkOutNote?: string | null; remarks?: string | null; breaks: AttendanceBreak[];
  createdAt?: string; updatedAt?: string; canCheckIn?: boolean; canCheckOut?: boolean; canStartBreak?: boolean; canEndBreak?: boolean;
  employeeCode: string; employeeName: string; department: string; team: string; date: string; checkIn: string | null; checkOut: string | null;
  breakMinutes: number; workingMinutes: number; punctuality: string; notes: string; device: string; ipAddress: string; updatedBy: string;
  pendingCorrection: AttendanceCorrectionRequest | null; activityHistory?: AttendanceActivity[];
}
export interface MyAttendance extends AttendanceRecord { serverCurrentTime: string; holiday: AttendanceHoliday | null; }
export type AttendanceHistory = AttendanceRecord & { holiday: AttendanceHoliday | null };
export interface AttendanceActivity { action: string; timestamp: string; performedBy: string; description: string; }
export interface AttendanceSummary { totalEmployees: number; presentToday: number; absentToday: number; lateToday: number; onLeave: number; workingRemotely: number; }
export interface MonthlyAttendanceDay { date: string; status: string; holiday?: AttendanceHoliday | null; }
export interface MonthlyAttendanceSummary { presentDays: number; absentDays: number; leaveDays: number; lateCount: number; totalWorkingMinutes: number; averageWorkingMinutes: number; }
export interface AttendancePagination { page: number; limit: number; total: number; pages: number; }
export interface AttendanceListResult { records: AttendanceRecord[]; pagination: AttendancePagination; }
export interface AttendanceHistoryResult { history: AttendanceHistory[]; calendar: MonthlyAttendanceDay[]; summary: MonthlyAttendanceSummary; pagination?: AttendancePagination; }
export interface AttendanceFilter { search: string; date: string; startDate?: string; endDate?: string; employeeId?: string; department: string; team: string; departmentId?: string; teamId?: string; status: string; source?: string; approvalStatus?: string; workMode: string; punctualityStatus?: string; sortBy: 'employee' | 'checkIn' | 'workingHours'; sortDirection: 'asc' | 'desc'; page: number; limit: number; }

export type CorrectionStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
export type CorrectionType = 'Missing Check-in' | 'Missing Checkout' | 'Incorrect Check-in' | 'Incorrect Checkout' | 'Incorrect Work Mode' | 'Incorrect Break Duration' | 'Other';
export interface CorrectionFilter { scope: 'mine' | 'pending' | 'reviewed'; search: string; status: CorrectionStatus | ''; page: number; limit: number; }
export interface AttendanceCorrectionRequest { id: string; requestCode: string; attendanceId: string; employeeId: string; employeeName: string; attendanceDate: string; type: CorrectionType; currentAttendance: string; requestedAttendance: string; requestedCheckIn: string | null; requestedCheckOut: string | null; requestedWorkMode: WorkMode | null; reason: string; submittedAt: string; status: CorrectionStatus; reviewer: string | null; reviewerComment: string; employeeNotes: string; attachmentName: string | null; isMine: boolean; currentValues?: Record<string, unknown>; requestedValues?: Record<string, unknown>; reviewedAt?: string | null; }
export interface CreateCorrectionRequestPayload { attendanceDate: string; type: CorrectionType; requestedCheckIn: string | null; requestedCheckOut: string | null; requestedWorkMode: WorkMode | null; requestedBreakMinutes: number | null; requestedNotes: string | null; reason: string; attachmentId: string | null; }
export interface CorrectionListResult { requests: AttendanceCorrectionRequest[]; pagination: AttendancePagination; }

export interface AttendanceSettings { id?: string; organizationId?: string; timezone: string; officeStartTime: string; officeEndTime: string; graceMinutes: number; fullDayMinutes: number; halfDayMinutes: number; breakTrackingEnabled: boolean; overtimeEnabled: boolean; lateMarkEnabled: boolean; earlyExitEnabled: boolean; requireAttendanceApproval: boolean; allowPortalCheckIn: boolean; allowManualAttendance: boolean; allowBiometricCsv: boolean; weekendDays: Weekday[]; allowedWorkModes: WorkMode[]; createdAt?: string; updatedAt?: string; maximumBreakMinutes: number; allowCorrectionRequests: boolean; /* display-only compatibility aliases */ gracePeriodMinutes: number; fullDayRequiredMinutes: number; halfDayMinimumMinutes: number; workingDays: string[]; weeklyOffs: Weekday[]; }
export interface UpdateAttendanceSettingsRequest { timezone?: string; officeStartTime?: string; officeEndTime?: string; graceMinutes?: number; fullDayMinutes?: number; halfDayMinutes?: number; breakTrackingEnabled?: boolean; overtimeEnabled?: boolean; lateMarkEnabled?: boolean; earlyExitEnabled?: boolean; requireAttendanceApproval?: boolean; allowPortalCheckIn?: boolean; allowManualAttendance?: boolean; allowBiometricCsv?: boolean; weekendDays?: Weekday[]; allowedWorkModes?: WorkMode[]; }
export interface CheckInPayload { workMode: WorkMode; note?: string; location?: { latitude?: number; longitude?: number; accuracy?: number; address?: string }; }
export interface CheckOutPayload { note?: string; }
export interface ManualAttendancePayload { employeeId: string; attendanceDate: string; status?: AttendanceStatus; checkInAt?: string | null; checkOutAt?: string | null; workMode?: WorkMode; remarks?: string; manualUpdateReason: string; }
export type UpdateAttendancePayload = Omit<Partial<ManualAttendancePayload>, 'employeeId' | 'attendanceDate'> & { manualUpdateReason: string };
export interface AttendanceActionResult<T> { data: T; message: string; status: number; }
export interface BiometricPreviewRow { rowNumber: number; employeeCode: string; date: string; checkIn: string; checkOut: string; employeeId: string | null; checkInAt: string | null; checkOutAt: string | null; status: 'valid' | 'invalid' | 'conflict'; errors: string[]; existing: { id: string; source: string } | null; }
export interface BiometricPreview { rows: BiometricPreviewRow[]; summary: { totalRows: number; validRows: number; invalidRows: number; conflictRows: number }; }
export interface BiometricImportBatch { id?: string; fileName: string; uploadedBy: string | AttendanceEmployee; uploadedAt: string; totalRows: number; validRows: number; invalidRows: number; duplicateRows: number; conflictRows: number; importedRows: number; status: 'previewed' | 'processing' | 'completed' | 'completed_with_errors' | 'failed' | string; errorSummary: unknown[]; conflictAction: 'skip' | 'replace'; }
