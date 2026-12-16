import { of } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { EmployeesService } from './employees.service';

describe('EmployeesService', () => {
  let service: EmployeesService;
  let api: { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn>; patch: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    api = { get: vi.fn(), post: vi.fn(), patch: vi.fn() };
    service = new EmployeesService(api as unknown as ApiService);
  });

  it('supports a non-paginated employee response', () => {
    api.get.mockReturnValue(of({ success: true, data: [{ _id: '1', name: 'A' }] }));
    service.getEmployeeList().subscribe((result) => {
      expect(result.employees).toHaveLength(1);
      expect(result.pagination).toBeUndefined();
    });
  });

  it('supports a paginated employee response', () => {
    api.get.mockReturnValue(of({ data: [{ _id: '1', name: 'A' }], pagination: { page: 1, limit: 25, total: 1, pages: 1 } }));
    service.getEmployeeList({ page: 1, limit: 25 }).subscribe((result) => {
      expect(result.pagination?.total).toBe(1);
      expect(api.get).toHaveBeenCalledWith('employees?page=1&limit=25');
    });
  });

  it('uses PATCH for edits and strips legacy salary fields from responses', () => {
    api.patch.mockReturnValue(of({ data: { _id: '1' } }));
    service.updateEmployee('1', { name: 'Updated' }).subscribe();
    expect(api.patch).toHaveBeenCalledWith('employees/1', { name: 'Updated' });

    api.get.mockReturnValue(of({ data: { _id: '1', name: 'A', salary: 100, salaryStructure: 'legacy' } }));
    service.getEmployeeById('1').subscribe((response) => {
      expect((response.data as any).salary).toBeUndefined();
      expect((response.data as any).salaryStructure).toBeUndefined();
    });
  });

  it('uses the dedicated status endpoint for deactivation and reactivation', () => {
    api.patch.mockReturnValue(of({ message: 'Updated' }));
    service.updateEmployeeStatus('1', 'inactive', 'Left company').subscribe();
    expect(api.patch).toHaveBeenCalledWith('employees/1/status', { status: 'inactive', reason: 'Left company' });
    service.updateEmployeeStatus('1', 'active').subscribe();
    expect(api.patch).toHaveBeenCalledWith('employees/1/status', { status: 'active', reason: undefined });
  });
});
