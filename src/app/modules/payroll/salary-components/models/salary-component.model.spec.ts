import { describe, expect, it } from 'vitest';
import { humanizeSalaryValue, mapSalaryComponentFormToPayload } from './salary-component.model';

describe('salary component mapping', () => {
  const base = { name: '  Basic Pay ', code: ' basic ', description: ' Base ', category: 'earning', calculationType: 'fixed', defaultValue: 1000, percentage: 20, percentageBase: 'gross', customBaseComponentCodes: ['HRA'], isTaxable: true, isStatutory: false, statutoryType: 'pf', affectsGross: true, affectsNetPay: true, affectsCTC: true, isProratable: true, isAttendanceLinked: false, attendanceLinkType: 'overtime', isRecurring: true, isVisibleOnPayslip: true, displayOrder: 1, status: 'active' };

  it('normalizes text and clears irrelevant conditional fields', () => {
    const payload = mapSalaryComponentFormToPayload(base);
    expect(payload.name).toBe('Basic Pay'); expect(payload.code).toBe('BASIC'); expect(payload.percentage).toBe(0);
    expect(payload.percentageBase).toBe('none'); expect(payload.customBaseComponentCodes).toEqual([]);
    expect(payload.statutoryType).toBe('none'); expect(payload.attendanceLinkType).toBe('none');
  });

  it('forces employer contributions to not affect net pay', () => {
    expect(mapSalaryComponentFormToPayload({ ...base, category: 'employer_contribution' }).affectsNetPay).toBe(false);
  });

  it('creates readable labels', () => {
    expect(humanizeSalaryValue('employer_contribution')).toBe('Employer Contribution');
    expect(humanizeSalaryValue('ctc')).toBe('CTC');
  });
});
