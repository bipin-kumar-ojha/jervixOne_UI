import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { EmployeeCreate } from './employee-create';
import { EmployeesService } from '../../employees.service';
import { DepartmentsService } from '../../../departments/departments.service';
import { DesignationService } from '../../../designations/designations.service';
import { RolesService } from '../../../../roles/services/roles.service';
import { PermissionService } from '../../../../../core/services/permission.service';
import { AlertService } from '../../../../../core/services/alert.service';

describe('EmployeeCreate', () => {
  let component: EmployeeCreate;
  let fixture: ComponentFixture<EmployeeCreate>;
  let employeesMock: {
    getEmployees: ReturnType<typeof vi.fn>;
    createEmployee: ReturnType<typeof vi.fn>;
    updateEmployee: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    employeesMock = {
      getEmployees: vi.fn().mockReturnValue(of([])),
      createEmployee: vi.fn().mockReturnValue(of({ success: true, data: {} })),
      updateEmployee: vi.fn().mockReturnValue(of({ success: true, data: {} })),
    };

    await TestBed.configureTestingModule({
      imports: [EmployeeCreate],
      providers: [
        { provide: EmployeesService, useValue: employeesMock },
        { provide: DepartmentsService, useValue: { getDepartments: vi.fn().mockReturnValue(of([])) } },
        { provide: DesignationService, useValue: { getAllDesignations: vi.fn().mockReturnValue(of([])) } },
        { provide: RolesService, useValue: { getRoles: vi.fn().mockReturnValue(of({ data: [] })) } },
        { provide: PermissionService, useValue: { has: vi.fn().mockReturnValue(true) } },
        {
          provide: AlertService,
          useValue: {
            confirm: vi.fn().mockResolvedValue(true),
            warning: vi.fn(),
            messageFrom: vi.fn((_e: any, fallback: string) => fallback),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EmployeeCreate);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create and allow submit on step 0 without validations in create mode', () => {
    expect(component).toBeTruthy();
    expect(component.form.valid).toBe(true);
    const submitBtn = (fixture.nativeElement as HTMLElement).querySelector('button[type="submit"]');
    expect(submitBtn?.textContent).toContain('Submit');
  });

  it('should submit with only minimal details filled in create mode', async () => {
    const createdSpy = vi.fn();
    const closeSpy = vi.fn();
    component.created.subscribe(createdSpy);
    component.close.subscribe(closeSpy);

    component.form.patchValue({
      name: 'Asha',
      officialEmail: 'asha@company.com',
    });

    await component.submit();

    expect(employeesMock.createEmployee).toHaveBeenCalledWith({
      name: 'Asha',
      officialEmail: 'asha@company.com',
    });
    expect(createdSpy).toHaveBeenCalled();
    expect(closeSpy).toHaveBeenCalled();
  });
});
