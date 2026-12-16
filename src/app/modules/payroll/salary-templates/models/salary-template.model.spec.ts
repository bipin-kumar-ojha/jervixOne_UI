import { describe, expect, it } from 'vitest';
import { SalaryTemplateComponent, toTemplateComponentPayload } from './salary-template.model';

describe('salary template payload mapper', () => {
  it('submits only permitted component overrides', () => {
    const component: SalaryTemplateComponent = { componentId: 'component-1', name: 'Basic Salary', code: 'BASIC', category: 'earning', calculationType: 'fixed', isTaxable: true, affectsGross: true, affectsNetPay: true, affectsCTC: true, value: 30000, percentage: 0, percentageBase: 'none', customBaseComponentCodes: ['IGNORED'], displayOrder: 1, isVisibleOnPayslip: true, isProratable: true };
    expect(toTemplateComponentPayload(component)).toEqual({ componentId: 'component-1', value: 30000, percentage: 0, percentageBase: 'none', customBaseComponentCodes: [], displayOrder: 1, isVisibleOnPayslip: true, isProratable: true });
    expect(toTemplateComponentPayload(component)).not.toHaveProperty('name');
    expect(toTemplateComponentPayload(component)).not.toHaveProperty('category');
    expect(toTemplateComponentPayload(component)).not.toHaveProperty('affectsGross');
  });
});
