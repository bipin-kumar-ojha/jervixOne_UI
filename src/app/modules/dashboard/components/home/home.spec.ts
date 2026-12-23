import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Home } from './home';
import { AuthService } from '../../../../core/services/auth.service';
import { PermissionService } from '../../../../core/services/permission.service';
import { EmployeesService } from '../../../organizations/employees/employees.service';
import { ProjectsService } from '../../../operations/projects/projects.service';
import { TaskAssignmentsService } from '../../../operations/components/task-assignments/task-assignments.service';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;
  let authMock: { getUser: ReturnType<typeof vi.fn> };
  let permissionMock: { has: ReturnType<typeof vi.fn> };
  let employeesMock: { getEmployees: ReturnType<typeof vi.fn> };
  let projectsMock: {
    getProjects: ReturnType<typeof vi.fn>;
    getProjectTaskSummary: ReturnType<typeof vi.fn>;
  };
  let tasksMock: {
    getTasks: ReturnType<typeof vi.fn>;
    getMyTasks: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    authMock = {
      getUser: vi.fn().mockReturnValue({
        name: 'Bipin Kumar',
        organization: { name: 'Jervix Labs' },
      }),
    };
    permissionMock = {
      has: vi.fn().mockReturnValue(true),
    };
    employeesMock = {
      getEmployees: vi.fn().mockReturnValue(of([{ _id: 'e1', status: 'active' }])),
    };
    projectsMock = {
      getProjects: vi.fn().mockReturnValue(
        of({
          data: [
            {
              _id: 'p1',
              projectName: 'JervixOne Launch',
              status: 'active',
              deliveryDate: new Date(Date.now() + 86_400_000 * 3).toISOString(),
            },
          ],
        }),
      ),
      getProjectTaskSummary: vi.fn().mockReturnValue(
        of({
          success: true,
          data: { taskCounts: { total: 4, completed: 3 }, employees: [{ _id: 'e1' }] },
        }),
      ),
    };
    tasksMock = {
      getTasks: vi.fn().mockReturnValue(
        of({
          data: [
            {
              _id: 't1',
              title: 'Finalize onboarding flow',
              status: 'in-progress',
              priority: 'high',
              dueDate: new Date(Date.now() + 86_400_000).toISOString(),
              projectId: { projectName: 'JervixOne Launch' },
              assignedTo: { name: 'Bipin Kumar' },
              timing: { usedMinutes: 15, isTimerRunning: true },
            },
            {
              _id: 't2',
              title: 'Verify billing setup',
              status: 'completed',
              priority: 'low',
              dueDate: new Date().toISOString(),
              projectId: { projectName: 'JervixOne Launch' },
              assignedTo: { name: 'Asha Rao' },
            },
          ],
        }),
      ),
      getMyTasks: vi.fn().mockReturnValue(of({ data: [] })),
    };

    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authMock },
        { provide: PermissionService, useValue: permissionMock },
        { provide: EmployeesService, useValue: employeesMock },
        { provide: ProjectsService, useValue: projectsMock },
        { provide: TaskAssignmentsService, useValue: tasksMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create and render executive header with user greeting', () => {
    expect(component).toBeTruthy();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.dash-header h1')?.textContent).toContain('Bipin');
    expect(compiled.querySelector('.dash-header__org')?.textContent).toContain('Jervix Labs');
  });

  it('should render dashboard skeleton and syncing indicator while loading', () => {
    const pendingEmployees$ = new Subject<any[]>();
    const pendingProjects$ = new Subject<any>();
    const pendingTasks$ = new Subject<any>();

    employeesMock.getEmployees.mockReturnValue(pendingEmployees$);
    projectsMock.getProjects.mockReturnValue(pendingProjects$);
    tasksMock.getTasks.mockReturnValue(pendingTasks$);

    const loadingFixture = TestBed.createComponent(Home);
    loadingFixture.detectChanges();

    const el = loadingFixture.nativeElement as HTMLElement;
    expect(el.querySelector('.dash-header.is-loading')).toBeTruthy();
    expect(el.querySelector('.dash-loading-pill')?.textContent).toContain('Syncing');
    expect(el.querySelector('.dash-skeleton-wrap')).toBeTruthy();
    expect(el.querySelector('.dash-loader-banner')).toBeTruthy();

    pendingEmployees$.complete();
    pendingProjects$.complete();
    pendingTasks$.complete();
    loadingFixture.destroy();
  });

  it('should compute completion rate and switch donut mode cleanly', async () => {
    expect(component.taskCompletionRate).toBe(50);
    expect(component.donutCenterValue).toBe('50%');

    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('.dash-segmented button');
    (buttons[1] as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(component.donutCenterLabel).toBe('Projects');
    expect(component.donutCenterValue).toBe('1');
  });
});
