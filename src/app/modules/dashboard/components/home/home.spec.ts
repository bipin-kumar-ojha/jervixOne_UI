import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Subject, of } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Home } from './home';
import { AuthService } from '../../../../core/services/auth.service';
import { ModuleService } from '../../../../core/services/module.service';
import { PermissionService } from '../../../../core/services/permission.service';
import { EmployeesService } from '../../../organizations/employees/employees.service';
import { ProjectsService } from '../../../operations/projects/projects.service';
import { TaskAssignmentsService } from '../../../operations/components/task-assignments/task-assignments.service';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;
  let authMock: { getUser: ReturnType<typeof vi.fn> };
  let permissionMock: { has: ReturnType<typeof vi.fn> };
  let moduleMock: {
    loaded: ReturnType<typeof signal<boolean>>;
    sidebarGroupedByCategory: ReturnType<typeof signal<any[]>>;
    loadModules: ReturnType<typeof vi.fn>;
    resolveAppRoute: ReturnType<typeof vi.fn>;
  };
  let employeesMock: { getEmployees: ReturnType<typeof vi.fn> };
  let projectsMock: {
    getProjects: ReturnType<typeof vi.fn>;
    getProjectTaskSummary: ReturnType<typeof vi.fn>;
  };
  let tasksMock: {
    getTasks: ReturnType<typeof vi.fn>;
    getMyTasks: ReturnType<typeof vi.fn>;
    startTask: ReturnType<typeof vi.fn>;
    pauseTask: ReturnType<typeof vi.fn>;
    resumeTask: ReturnType<typeof vi.fn>;
    completeTask: ReturnType<typeof vi.fn>;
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
    moduleMock = {
      loaded: signal(true),
      sidebarGroupedByCategory: signal([
        {
          category: 'People',
          items: [
            { moduleCode: 'EMPLOYEES', name: 'Employees', icon: 'users', route: '/employees' },
            { moduleCode: 'ATTENDANCE', name: 'Attendance', icon: 'clock', route: '/attendance' },
          ],
        },
        {
          category: 'Operations',
          items: [
            { moduleCode: 'PROJECTS', name: 'Projects', icon: 'folder', route: '/projects' },
          ],
        },
      ]),
      loadModules: vi.fn().mockReturnValue(of([])),
      resolveAppRoute: vi.fn((item: any) => `/app${item.route}`),
    };
    employeesMock = {
      getEmployees: vi.fn().mockReturnValue(
        of([
          { _id: 'e1', status: 'active', employmentType: 'full-time', department: { name: 'Engineering' } },
        ]),
      ),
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
              status: 'assigned',
              priority: 'high',
              dueDate: new Date(Date.now() + 86_400_000).toISOString(),
              projectId: { projectName: 'JervixOne Launch' },
              assignedTo: { name: 'Bipin Kumar' },
            },
            {
              _id: 't2',
              title: 'Verify billing setup',
              status: 'completed',
              priority: 'low',
              dueDate: new Date().toISOString(),
              completedAt: new Date().toISOString(),
              projectId: { projectName: 'JervixOne Launch' },
              assignedTo: { name: 'Asha Rao' },
            },
          ],
        }),
      ),
      getMyTasks: vi.fn().mockReturnValue(of({ data: [] })),
      startTask: vi.fn().mockReturnValue(
        of({
          success: true,
          message: 'Timer started',
          data: {
            _id: 't1',
            title: 'Finalize onboarding flow',
            status: 'in-progress',
            priority: 'high',
            dueDate: new Date(Date.now() + 86_400_000).toISOString(),
            projectId: { projectName: 'JervixOne Launch' },
            assignedTo: { name: 'Bipin Kumar' },
            timing: { usedMinutes: 0, isTimerRunning: true },
          },
        }),
      ),
      pauseTask: vi.fn().mockReturnValue(of({ success: true })),
      resumeTask: vi.fn().mockReturnValue(of({ success: true })),
      completeTask: vi.fn().mockReturnValue(of({ success: true })),
    };

    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authMock },
        { provide: PermissionService, useValue: permissionMock },
        { provide: ModuleService, useValue: moduleMock },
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

  it('should create and render executive header, statistics charts, and interactive service tiles', () => {
    expect(component).toBeTruthy();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.dash-header h1')?.textContent).toContain('Bipin');
    expect(compiled.querySelector('.dash-header__org')?.textContent).toContain('Jervix Labs');
    expect(compiled.querySelector('.dash-area-svg')).toBeTruthy();
    expect(compiled.querySelector('.dash-donut-svg-box svg')).toBeTruthy();
    expect(compiled.querySelectorAll('.dash-service-tile').length).toBe(3);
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

  it('should filter services by category and switch donut mode cleanly', async () => {
    const el = fixture.nativeElement as HTMLElement;
    const filterButtons = el.querySelectorAll('.dash-filter-pill');
    expect(filterButtons.length).toBe(3);

    (filterButtons[2] as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(el.querySelectorAll('.dash-service-tile').length).toBe(1);

    component.setDonutMode('workforce');
    await fixture.whenStable();
    expect(component.donutCenterLabel).toBe('Employees');
    expect(component.donutCenterValue).toBe('1');
  });

  it('should run inline task start action and update active timers', async () => {
    const el = fixture.nativeElement as HTMLElement;
    const startBtn = el.querySelector('.dash-inline-btn--start') as HTMLButtonElement;
    expect(startBtn).toBeTruthy();

    startBtn.click();
    await fixture.whenStable();

    expect(tasksMock.startTask).toHaveBeenCalledWith('t1');
    expect(component.activeTimers.length).toBe(1);
    expect(el.querySelector('.dash-notice')?.textContent).toContain('Timer started');
  });
});
