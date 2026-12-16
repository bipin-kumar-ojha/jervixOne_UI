export type SalaryComponentCategory = 'earning' | 'deduction' | 'employer_contribution';
export type SalaryComponentCalculationType = 'fixed' | 'percentage' | 'variable' | 'formula_placeholder';
export type SalaryComponentPercentageBase = 'none' | 'basic' | 'gross' | 'ctc' | 'custom';
export type SalaryComponentStatutoryType = 'none' | 'pf' | 'esi' | 'professional_tax' | 'tds' | 'gratuity' | 'bonus' | 'other';
export type SalaryComponentAttendanceLinkType = 'none' | 'loss_of_pay' | 'late_deduction' | 'overtime' | 'absent_deduction' | 'short_hours';
export type SalaryComponentStatus = 'active' | 'inactive';
export type SalaryComponentDrawerMode = 'create' | 'edit' | 'view';

export interface SalaryComponent {
  id: string; name: string; code: string; description: string;
  category: SalaryComponentCategory; calculationType: SalaryComponentCalculationType;
  defaultValue: number; percentage: number; percentageBase: SalaryComponentPercentageBase;
  customBaseComponentCodes: string[]; isTaxable: boolean; isStatutory: boolean;
  statutoryType: SalaryComponentStatutoryType; affectsGross: boolean; affectsNetPay: boolean;
  affectsCTC: boolean; isProratable: boolean; isAttendanceLinked: boolean;
  attendanceLinkType: SalaryComponentAttendanceLinkType; isRecurring: boolean;
  isVisibleOnPayslip: boolean; displayOrder: number; status: SalaryComponentStatus;
  isSystemDefined: boolean; isEditable: boolean; createdBy: string | null; updatedBy: string | null;
  createdAt: string; updatedAt: string; deactivatedBy?: string | null; deactivatedAt?: string | null;
  deactivationReason?: string | null;
}

export type SalaryComponentPayload = Omit<SalaryComponent,
  'id' | 'isSystemDefined' | 'isEditable' | 'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt' |
  'deactivatedBy' | 'deactivatedAt' | 'deactivationReason'>;

export interface SalaryComponentOption { code: string; name: string; category?: SalaryComponentCategory; }
export interface SalaryComponentPagination { page: number; limit: number; total: number; totalPages: number; }
export interface SalaryComponentListResult { data: SalaryComponent[]; pagination: SalaryComponentPagination; }
export interface SalaryComponentQuery {
  search?: string; category?: string; calculationType?: string; status?: string; isTaxable?: string;
  isStatutory?: string; statutoryType?: string; isAttendanceLinked?: string; attendanceLinkType?: string;
  isSystemDefined?: string; page: number; limit: number; sortBy?: string; sortOrder?: 'asc' | 'desc';
}

export interface ApiEnvelope<T> { success: boolean; message: string; data: T; pagination?: SalaryComponentPagination; }

export const SALARY_COMPONENT_PERMISSIONS = {
  view: 'payroll.salary_component.view', create: 'payroll.salary_component.create',
  update: 'payroll.salary_component.update', status: 'payroll.salary_component.status_update',
  setup: 'payroll.salary_component.setup',
} as const;

export function humanizeSalaryValue(value: string | null | undefined): string {
  if (!value || value === 'none') return 'None';
  const special: Record<string, string> = { ctc: 'CTC', pf: 'PF', esi: 'ESI', tds: 'TDS' };
  return special[value] || value.split('_').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

export function mapSalaryComponentFormToPayload(raw: Record<string, any>): SalaryComponentPayload {
  const calculationType = raw['calculationType'] as SalaryComponentCalculationType;
  const percentageBase = calculationType === 'percentage' ? raw['percentageBase'] : 'none';
  return {
    name: String(raw['name'] || '').trim(), code: String(raw['code'] || '').trim().toUpperCase(),
    description: String(raw['description'] || '').trim(), category: raw['category'], calculationType,
    defaultValue: Number(raw['defaultValue']) || 0, percentage: calculationType === 'percentage' ? Number(raw['percentage']) || 0 : 0,
    percentageBase, customBaseComponentCodes: percentageBase === 'custom' ? raw['customBaseComponentCodes'] || [] : [],
    isTaxable: !!raw['isTaxable'], isStatutory: !!raw['isStatutory'], statutoryType: raw['isStatutory'] ? raw['statutoryType'] : 'none',
    affectsGross: !!raw['affectsGross'], affectsNetPay: raw['category'] === 'employer_contribution' ? false : !!raw['affectsNetPay'],
    affectsCTC: !!raw['affectsCTC'], isProratable: !!raw['isProratable'], isAttendanceLinked: !!raw['isAttendanceLinked'],
    attendanceLinkType: raw['isAttendanceLinked'] ? raw['attendanceLinkType'] : 'none', isRecurring: !!raw['isRecurring'],
    isVisibleOnPayslip: !!raw['isVisibleOnPayslip'], displayOrder: Number(raw['displayOrder']) || 0, status: raw['status'],
  };
}
