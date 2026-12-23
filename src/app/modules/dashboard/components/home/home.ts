import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { ModuleService } from '../../../../core/services/module.service';
import { PermissionService } from '../../../../core/services/permission.service';
import { IconComponent } from '../../../../shared/components/icon.component';
import { Employee } from '../../../organizations/employees/employee.model';
import { EmployeesService } from '../../../organizations/employees/employees.service';
import {
  ApiTask,
  TaskAssignmentsService,
} from '../../../operations/components/task-assignments/task-assignments.service';
import { Project } from '../../../operations/projects/projects.model';
import {
  ProjectTaskSummary,
  ProjectsService,
} from '../../../operations/projects/projects.service';

interface DashboardProject {
  project: Project;
  summary: ProjectTaskSummary | null;
  progress: number;
}

interface DashboardMetric {
  label: string;
  value: number;
  suffix?: string;
  support: string;
  pill: string;
  pillTone?: 'default' | 'good' | 'warn';
  icon: 'employees' | 'projects' | 'tasks' | 'timer' | 'completion';
  route: string;
  ringPct?: number;
  loading: boolean;
}

interface QuickAction {
  label: string;
  permission: string;
  route: string;
  icon: 'employee' | 'project' | 'task' | 'user';
}

interface DonutSegment {
  label: string;
  value: number;
  pct: number;
  color: string;
  dash: string;
  offset: number;
}

interface TrendPoint {
  key: string;
  label: string;
  completed: number;
  open: number;
  overdue: number;
  total: number;
}

interface TrendCoord {
  x: number;
  yCompleted: number;
  completedH: number;
  openH: number;
  overdueH: number;
  point: TrendPoint;
}

interface DepartmentStat {
  name: string;
  count: number;
  pct: number;
  color: string;
}

interface ServiceTile {
  code: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  route: string;
  tone: 'teal' | 'blue' | 'indigo' | 'emerald' | 'amber';
}

type TimeRange = '7d' | '30d' | 'all';
type DonutMode = 'tasks' | 'projects' | 'workforce';
type BreakdownMode = 'projects' | 'departments';
type TaskFilter = 'open' | 'in-progress' | 'due-soon';

const MINI_RING_CIRCUMFERENCE = 2 * Math.PI * 17;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * 60;
const BAR_PALETTE = ['#0d8a78', '#2563eb', '#7c3aed', '#0891b2', '#d97706', '#059669'];
const SERVICE_TONES: ServiceTile['tone'][] = ['teal', 'blue', 'indigo', 'emerald', 'amber'];

@Component({
  selector: 'app-home',
  imports: [CommonModule, RouterModule, IconComponent],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private permissionService = inject(PermissionService);
  private moduleService = inject(ModuleService, { optional: true });
  private cdr = inject(ChangeDetectorRef);
  private employeesService = inject(EmployeesService);
  private projectsService = inject(ProjectsService);
  private taskAssignmentsService = inject(TaskAssignmentsService);

  readonly today = new Date();
  readonly miniRingCirc = MINI_RING_CIRCUMFERENCE;
  readonly barPalette = BAR_PALETTE;
  readonly chartWidth = 680;
  readonly chartHeight = 226;
  readonly chartPadL = 36;
  readonly chartPadR = 16;
  readonly chartPadT = 18;
  readonly chartPadB = 34;

  readonly quickActions: QuickAction[] = [
    {
      label: 'Add Employee',
      permission: 'employee.create',
      route: '/app/organizations/employees',
      icon: 'employee',
    },
    {
      label: 'Create Project',
      permission: 'projects.create',
      route: '/app/operations/projects',
      icon: 'project',
    },
    {
      label: 'Assign Task',
      permission: 'taskAssignments.create',
      route: '/app/operations/task-assignments',
      icon: 'task',
    },
    {
      label: 'Add User',
      permission: 'users.create',
      route: '/app/users',
      icon: 'user',
    },
  ];

  firstName = 'there';
  orgName = '';
  employees: Employee[] = [];
  projects: Project[] = [];
  tasks: ApiTask[] = [];
  projectProgress: DashboardProject[] = [];
  employeeLoading = false;
  projectLoading = false;
  taskLoading = false;
  employeeError = '';
  projectError = '';
  taskError = '';

  readonly timeRange = signal<TimeRange>('7d');
  readonly donutMode = signal<DonutMode>('tasks');
  readonly breakdownMode = signal<BreakdownMode>('projects');
  readonly taskFilter = signal<TaskFilter>('open');
  readonly serviceCategory = signal<string>('All');
  readonly hoveredChartIndex = signal<number | null>(null);
  readonly busyTaskId = signal<string | null>(null);
  readonly actionNotice = signal<string | null>(null);

  now = Date.now();
  private tasksCapturedAt = Date.now();
  private displayedValues: Record<string, number> = {};
  private animationFrames = new Map<string, number>();
  private timerId: ReturnType<typeof setInterval> | null = null;
  private destroyed = false;

  ngOnInit(): void {
    const user = this.authService.getUser();
    this.firstName = user?.name?.trim().split(/\s+/)[0] || 'there';
    this.orgName = user?.organization?.name || localStorage.getItem('org_name') || 'Your organization';

    if (!this.can('taskAssignments.view')) {
      if (this.can('projects.view')) {
        this.donutMode.set('projects');
      } else if (this.can('employee.view')) {
        this.donutMode.set('workforce');
      }
    }

    if (!this.can('projects.view') && this.can('employee.view')) {
      this.breakdownMode.set('departments');
    }

    if (this.moduleService && !this.moduleService.loaded()) {
      this.moduleService.loadModules().subscribe();
    }

    this.loadDashboard();
    this.timerId = setInterval(() => {
      this.now = Date.now();
      this.refreshView();
    }, 1000);
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.timerId) clearInterval(this.timerId);
    this.animationFrames.forEach((frame) => cancelAnimationFrame(frame));
  }

  can(permission: string): boolean {
    return this.permissionService.has(permission);
  }

  get isAnyLoading(): boolean {
    return this.employeeLoading || this.projectLoading || this.taskLoading;
  }

  get isInitialLoading(): boolean {
    return (
      this.isAnyLoading &&
      !this.employees.length &&
      !this.projects.length &&
      !this.tasks.length &&
      !this.employeeError &&
      !this.projectError &&
      !this.taskError
    );
  }

  get greeting(): string {
    const hour = this.today.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  get visibleQuickActions(): QuickAction[] {
    return this.quickActions.filter((action) => this.can(action.permission));
  }

  get primaryQuickAction(): QuickAction | null {
    return this.visibleQuickActions[0] ?? null;
  }

  get secondaryQuickActions(): QuickAction[] {
    return this.visibleQuickActions.slice(1);
  }

  get completedTasks(): ApiTask[] {
    return this.tasks.filter((task) => task.status === 'completed');
  }

  get taskCompletionRate(): number {
    if (this.tasks.length) {
      return Math.round((this.completedTasks.length / this.tasks.length) * 100);
    }
    if (this.projectProgress.length) {
      const totalPct = this.projectProgress.reduce((sum, item) => sum + item.progress, 0);
      return Math.round(totalPct / this.projectProgress.length);
    }
    return 0;
  }

  get metrics(): DashboardMetric[] {
    const metrics: DashboardMetric[] = [];

    if (this.can('employee.view')) {
      metrics.push({
        label: 'Total Employees',
        value: this.employees.length,
        support: `${this.activeEmployees} active team members`,
        pill: 'Live',
        icon: 'employees',
        route: '/app/organizations/employees',
        loading: this.employeeLoading,
      });
    }

    if (this.can('projects.view')) {
      metrics.push({
        label: 'Active Projects',
        value: this.activeProjects.length,
        support: `${this.projects.length} projects in workspace`,
        pill: this.projectProgress.length ? `${this.projectProgress.length} tracked` : 'Workspace',
        icon: 'projects',
        route: '/app/operations/projects',
        loading: this.projectLoading,
      });
    }

    if (this.can('taskAssignments.view')) {
      metrics.push(
        {
          label: 'Task Completion',
          value: this.taskCompletionRate,
          suffix: '%',
          support: `${this.completedTasks.length} of ${this.tasks.length} tasks completed`,
          pill: 'Health',
          pillTone: this.taskCompletionRate >= 75 || !this.tasks.length ? 'good' : 'default',
          icon: 'completion',
          route: '/app/operations/task-assignments',
          ringPct: this.taskCompletionRate,
          loading: this.taskLoading,
        },
        {
          label: 'Open Tasks',
          value: this.openTasks.length,
          support: `${this.dueSoonTasks.length} due within 7 days`,
          pill: this.dueSoonTasks.length ? `${this.dueSoonTasks.length} due soon` : 'Queue',
          pillTone: this.dueSoonTasks.some((t) => this.isOverdue(t.dueDate)) ? 'warn' : 'default',
          icon: 'tasks',
          route: '/app/operations/task-assignments',
          loading: this.taskLoading,
        },
        {
          label: 'Active Timers',
          value: this.activeTimers.length,
          support: this.activeTimers.length ? 'Work currently in progress' : 'No timers running now',
          pill: this.activeTimers.length ? 'Running' : 'Idle',
          pillTone: this.activeTimers.length ? 'good' : 'default',
          icon: 'timer',
          route: '/app/operations/task-assignments',
          loading: this.taskLoading,
        },
      );
    }

    return metrics.slice(0, 5);
  }

  get activeEmployees(): number {
    return this.employees.filter((employee) =>
      !employee.status || employee.status.toLowerCase() === 'active'
    ).length;
  }

  get activeProjects(): Project[] {
    return this.projects.filter((project) => project.status === 'active');
  }

  get openTasks(): ApiTask[] {
    return this.tasks.filter((task) => task.status !== 'completed');
  }

  get filteredTasks(): ApiTask[] {
    const mode = this.taskFilter();
    if (mode === 'in-progress') {
      return this.openTasks.filter((task) => task.status === 'in-progress');
    }
    if (mode === 'due-soon') {
      return this.dueSoonTasks;
    }
    return this.openTasks;
  }

  get activeTimers(): ApiTask[] {
    return this.tasks.filter((task) =>
      Boolean(task.timing?.isTimerRunning ?? task.status === 'in-progress')
    );
  }

  get dueSoonTasks(): ApiTask[] {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const limit = new Date(today);
    limit.setDate(limit.getDate() + 7);

    return this.openTasks
      .filter((task) => {
        const dueDate = this.parseDate(task.dueDate);
        return dueDate && dueDate <= limit;
      })
      .sort((a, b) => this.dateValue(a.dueDate) - this.dateValue(b.dueDate))
      .slice(0, 5);
  }

  get departmentStats(): DepartmentStat[] {
    const mapByDept = new Map<string, number>();
    this.employees.forEach((emp) => {
      const deptName =
        (typeof emp.department === 'object' ? emp.department?.name : emp.department) || 'General';
      mapByDept.set(deptName, (mapByDept.get(deptName) || 0) + 1);
    });

    const total = this.employees.length;
    return Array.from(mapByDept.entries())
      .map(([name, count], idx) => ({
        name,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
        color: BAR_PALETTE[idx % BAR_PALETTE.length],
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }

  get availableServices(): ServiceTile[] {
    const groups = this.moduleService?.sidebarGroupedByCategory() || [];
    const dynamicTiles: ServiceTile[] = [];
    const seenRoutes = new Set<string>();

    groups.forEach((group) => {
      group.items.forEach((item) => {
        const code = (item.moduleCode || '').toUpperCase();
        if (code === 'DASHBOARD') return;
        const route = this.moduleService?.resolveAppRoute(item) || '/app/home';
        if (seenRoutes.has(route)) return;
        seenRoutes.add(route);
        dynamicTiles.push({
          code: code || item.name,
          name: item.name,
          description: this.describeService(code, group.category),
          category: group.category || 'Workspace',
          icon: item.icon || 'layers',
          route,
          tone: SERVICE_TONES[dynamicTiles.length % SERVICE_TONES.length],
        });
      });
    });

    if (dynamicTiles.length > 0) {
      return dynamicTiles;
    }

    // Permission-aware fallback services when dynamic modules haven't loaded
    const fallbacks: Array<ServiceTile & { visible: boolean }> = [
      {
        code: 'ATTENDANCE',
        name: 'Attendance & Check-In',
        description: 'Track shifts, daily check-ins, and punctuality.',
        category: 'Time & Leave',
        icon: 'clock',
        route: this.can('attendance.view') ? '/app/attendance' : '/app/attendance/my',
        tone: 'teal',
        visible: this.can('attendance.view') || this.can('attendance.view_own'),
      },
      {
        code: 'LEAVE_MANAGEMENT',
        name: 'Leave Management',
        description: 'Apply for leave, check balances, and review approvals.',
        category: 'Time & Leave',
        icon: 'calendar',
        route: '/app/leaves',
        tone: 'blue',
        visible:
          this.can('leave.view_own') ||
          this.can('leave.view_team') ||
          this.can('leave.view_all') ||
          this.can('leave.apply'),
      },
      {
        code: 'EMPLOYEES',
        name: 'Employee Directory',
        description: 'Manage team profiles, roles, and reporting lines.',
        category: 'Organization',
        icon: 'users',
        route: '/app/organizations/employees',
        tone: 'indigo',
        visible: this.can('employee.view'),
      },
      {
        code: 'PROJECTS',
        name: 'Projects & Delivery',
        description: 'Monitor milestones, assignees, and delivery dates.',
        category: 'Operations',
        icon: 'folder',
        route: '/app/operations/projects',
        tone: 'emerald',
        visible: this.can('projects.view'),
      },
      {
        code: 'TASKS',
        name: 'Task Assignments',
        description: 'Start work timers, update status, and track due dates.',
        category: 'Operations',
        icon: 'check-square',
        route: '/app/operations/task-assignments',
        tone: 'amber',
        visible: this.can('taskAssignments.view'),
      },
      {
        code: 'PAYROLL',
        name: 'Payroll & Salary',
        description: 'Configure salary components and employee templates.',
        category: 'Finance',
        icon: 'credit-card',
        route: '/app/payroll',
        tone: 'teal',
        visible: this.can('salaryComponents.view') || this.can('salaryTemplates.view'),
      },
    ];

    return fallbacks.filter((item) => item.visible);
  }

  get serviceCategories(): string[] {
    const cats = new Set<string>(['All']);
    this.availableServices.forEach((s) => cats.add(s.category));
    return Array.from(cats);
  }

  get filteredServices(): ServiceTile[] {
    const cat = this.serviceCategory();
    const list =
      cat === 'All'
        ? this.availableServices
        : this.availableServices.filter((s) => s.category === cat);
    return list.slice(0, 6);
  }

  /* -------------------------------------------------------------------------- */
  /* Interactive SVG Trend Statistics Chart                                     */
  /* -------------------------------------------------------------------------- */
  get trendSeries(): { points: TrendPoint[]; hasData: boolean } {
    const byDay = new Map<string, TrendPoint>();
    const todayKey = this.toDayKey(new Date());

    const ensureBucket = (key: string) => {
      if (!byDay.has(key)) {
        byDay.set(key, {
          key,
          label: this.shortDayLabel(key),
          completed: 0,
          open: 0,
          overdue: 0,
          total: 0,
        });
      }
      return byDay.get(key)!;
    };

    this.tasks.forEach((task) => {
      const refDate =
        task.status === 'completed'
          ? this.parseDate(task.completedAt || task.dueDate || task.startedAt || '')
          : this.parseDate(task.dueDate || task.startedAt || '');
      const key = refDate ? this.toDayKey(refDate) : todayKey;
      const bucket = ensureBucket(key);

      if (task.status === 'completed') {
        bucket.completed += 1;
      } else if (this.isOverdue(task.dueDate)) {
        bucket.overdue += 1;
      } else {
        bucket.open += 1;
      }
      bucket.total += 1;
    });

    this.projects.forEach((project) => {
      const refDate = this.parseDate(project.deliveryDate || '');
      if (!refDate) return;
      const key = this.toDayKey(refDate);
      const bucket = ensureBucket(key);
      if (project.status === 'completed') {
        bucket.completed += 1;
      } else if (this.projectDeadlineState(project) === 'overdue') {
        bucket.overdue += 1;
      } else {
        bucket.open += 1;
      }
      bucket.total += 1;
    });

    const range = this.timeRange();
    if (range === 'all') {
      const sorted = Array.from(byDay.values()).sort((a, b) => a.key.localeCompare(b.key));
      const points =
        sorted.length > 0
          ? sorted.slice(-14)
          : [
              {
                key: todayKey,
                label: this.shortDayLabel(todayKey),
                completed: 0,
                open: 0,
                overdue: 0,
                total: 0,
              },
            ];
      return { points, hasData: this.tasks.length > 0 || this.projects.length > 0 };
    }

    const days = range === '7d' ? 7 : 14;
    const points: TrendPoint[] = [];
    const base = new Date();
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      const key = this.toDayKey(d);
      points.push(
        byDay.get(key) || {
          key,
          label: this.shortDayLabel(key),
          completed: 0,
          open: 0,
          overdue: 0,
          total: 0,
        },
      );
    }

    const hasData = points.some((p) => p.total > 0);
    return { points, hasData };
  }

  get chartMeta(): {
    yTicks: Array<{ val: number; y: number }>;
    coords: TrendCoord[];
    barWidth: number;
    hitWidth: number;
    linePath: string;
    areaPath: string;
    hasData: boolean;
    labelEvery: number;
  } {
    const { points, hasData } = this.trendSeries;
    const innerW = this.chartWidth - this.chartPadL - this.chartPadR;
    const innerH = this.chartHeight - this.chartPadT - this.chartPadB;

    const maxVal = Math.max(4, ...points.map((p) => p.total));
    const niceMax = Math.ceil(maxVal / 4) * 4;
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const val = Math.round(niceMax * t);
      const y = this.chartPadT + innerH - (val / niceMax) * innerH;
      return { val, y };
    });

    const stepX = points.length > 1 ? innerW / (points.length - 1) : innerW / 2;
    const barWidth = Math.max(8, Math.min(26, (innerW / Math.max(points.length, 1)) * 0.44));
    const hitWidth = Math.max(barWidth * 1.3, stepX);

    const coords: TrendCoord[] = points.map((p, i) => {
      const x = points.length > 1 ? this.chartPadL + i * stepX : this.chartPadL + innerW / 2;
      const completedH = (p.completed / niceMax) * innerH;
      const openH = (p.open / niceMax) * innerH;
      const overdueH = (p.overdue / niceMax) * innerH;
      const yCompleted = this.chartPadT + innerH - (p.total / niceMax) * innerH;
      return { x, yCompleted, completedH, openH, overdueH, point: p };
    });

    const linePath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yCompleted.toFixed(1)}`)
      .join(' ');

    const baselineY = (this.chartPadT + innerH).toFixed(1);
    const areaPath =
      coords.length > 0
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY} L ${coords[0].x.toFixed(1)} ${baselineY} Z`
        : '';

    return {
      yTicks,
      coords,
      barWidth,
      hitWidth,
      linePath,
      areaPath,
      hasData,
      labelEvery: Math.max(1, Math.ceil(points.length / 7)),
    };
  }

  get activeTrendPoint(): TrendPoint | null {
    const idx = this.hoveredChartIndex();
    if (idx === null) return null;
    return this.chartMeta.coords[idx]?.point ?? null;
  }

  get donutCenterValue(): string {
    if (this.donutMode() === 'projects') {
      return String(this.projects.length);
    }
    if (this.donutMode() === 'workforce') {
      return String(this.employees.length);
    }
    return this.tasks.length ? `${this.taskCompletionRate}%` : '0%';
  }

  get donutCenterLabel(): string {
    if (this.donutMode() === 'projects') return 'Projects';
    if (this.donutMode() === 'workforce') return 'Employees';
    return 'Completed';
  }

  get donutTotal(): number {
    if (this.donutMode() === 'projects') return this.projects.length;
    if (this.donutMode() === 'workforce') return this.employees.length;
    return this.tasks.length;
  }

  get donutSegments(): DonutSegment[] {
    const mode = this.donutMode();
    const raw =
      mode === 'projects'
        ? [
            {
              label: 'Active',
              value: this.projects.filter((p) => p.status === 'active').length,
              color: '#0d8a78',
            },
            {
              label: 'Completed',
              value: this.projects.filter((p) => p.status === 'completed').length,
              color: '#10b981',
            },
            {
              label: 'On Hold',
              value: this.projects.filter((p) => p.status === 'on-hold').length,
              color: '#f59e0b',
            },
            {
              label: 'Other',
              value: this.projects.filter(
                (p) => p.status !== 'active' && p.status !== 'completed' && p.status !== 'on-hold'
              ).length,
              color: '#94a3b8',
            },
          ]
        : mode === 'workforce'
          ? [
              {
                label: 'Full-Time',
                value: this.employees.filter((e) => !e.employmentType || e.employmentType === 'full-time').length,
                color: '#0d8a78',
              },
              {
                label: 'Part-Time',
                value: this.employees.filter((e) => e.employmentType === 'part-time').length,
                color: '#2563eb',
              },
              {
                label: 'Contract',
                value: this.employees.filter((e) => e.employmentType === 'contract').length,
                color: '#7c3aed',
              },
              {
                label: 'Intern',
                value: this.employees.filter((e) => e.employmentType === 'intern').length,
                color: '#f59e0b',
              },
            ]
          : [
              {
                label: 'Completed',
                value: this.completedTasks.length,
                color: '#10b981',
              },
              {
                label: 'In Progress',
                value: this.tasks.filter((t) => t.status === 'in-progress').length,
                color: '#0d8a78',
              },
              {
                label: 'Assigned',
                value: this.tasks.filter((t) => t.status === 'assigned').length,
                color: '#2563eb',
              },
              {
                label: 'Paused / Blocked',
                value: this.tasks.filter((t) => t.status === 'paused' || t.status === 'blocked').length,
                color: '#f59e0b',
              },
            ];

    const total = raw.reduce((sum, item) => sum + item.value, 0);
    let cumulative = 0;

    return raw.map((item) => {
      const frac = total > 0 ? item.value / total : 0;
      const dashLen = frac * DONUT_CIRCUMFERENCE;
      const offset = -cumulative * DONUT_CIRCUMFERENCE;
      cumulative += frac;
      return {
        ...item,
        pct: total > 0 ? Math.round(frac * 100) : 0,
        dash: `${dashLen} ${DONUT_CIRCUMFERENCE - dashLen}`,
        offset,
      };
    });
  }

  get workspaceSummary(): string {
    if (this.employeeLoading || this.projectLoading || this.taskLoading) {
      return `We're preparing the latest view of ${this.orgName}.`;
    }

    const parts: string[] = [];
    if (this.can('employee.view')) parts.push(`${this.activeEmployees} active team members`);
    if (this.can('projects.view')) parts.push(`${this.activeProjects.length} active projects`);
    if (this.can('taskAssignments.view')) parts.push(`${this.openTasks.length} open tasks`);

    if (!parts.length) return `Welcome back to ${this.orgName}.`;
    if (parts.length === 1) return `You have visibility into ${parts[0]}.`;

    return `Your workspace has ${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}.`;
  }

  setTimeRange(range: TimeRange): void {
    this.timeRange.set(range);
  }

  setDonutMode(mode: DonutMode): void {
    this.donutMode.set(mode);
  }

  setBreakdownMode(mode: BreakdownMode): void {
    this.breakdownMode.set(mode);
  }

  setTaskFilter(filter: TaskFilter): void {
    this.taskFilter.set(filter);
  }

  setServiceCategory(category: string): void {
    this.serviceCategory.set(category);
  }

  dismissNotice(): void {
    this.actionNotice.set(null);
  }

  runTaskAction(task: ApiTask, action: 'start' | 'pause' | 'resume' | 'complete', event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (!task._id || this.busyTaskId()) return;

    this.busyTaskId.set(task._id);
    const request$ =
      action === 'start'
        ? this.taskAssignmentsService.startTask(task._id)
        : action === 'pause'
          ? this.taskAssignmentsService.pauseTask(task._id)
          : action === 'resume'
            ? this.taskAssignmentsService.resumeTask(task._id)
            : this.taskAssignmentsService.completeTask(task._id);

    request$.subscribe({
      next: (res) => {
        const updated = res.data;
        if (updated) {
          this.tasks = this.tasks.map((t) => (t._id === task._id ? updated : t));
          this.tasksCapturedAt = Date.now();
          this.animateMetric('Task Completion', this.taskCompletionRate);
          this.animateMetric('Open Tasks', this.openTasks.length);
          this.animateMetric('Active Timers', this.activeTimers.length);
        }
        this.busyTaskId.set(null);
        this.actionNotice.set(res.message || `Task "${task.title}" updated.`);
        this.refreshView();
      },
      error: () => {
        this.busyTaskId.set(null);
        this.actionNotice.set(`Could not update "${task.title}". Open Task Assignments to manage it.`);
        this.refreshView();
      },
    });
  }

  miniRingOffset(pct: number): number {
    const clamped = Math.max(0, Math.min(100, pct));
    return MINI_RING_CIRCUMFERENCE - (clamped / 100) * MINI_RING_CIRCUMFERENCE;
  }

  deadlineBucket(dateStr: string): 'overdue' | 'today' | 'upcoming' {
    const parsed = this.parseDate(dateStr);
    if (!parsed) return 'upcoming';
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endToday = startToday + 86_400_000;
    const t = parsed.getTime();
    if (t < startToday) return 'overdue';
    if (t < endToday) return 'today';
    return 'upcoming';
  }

  loadDashboard(): void {
    if (this.can('employee.view')) this.loadEmployees();
    if (this.can('projects.view')) this.loadProjects();
    if (this.can('taskAssignments.view')) this.loadTasks();
  }

  loadEmployees(): void {
    this.employeeLoading = true;
    this.employeeError = '';
    this.employeesService.getEmployees().subscribe({
      next: (employees) => {
        this.employees = employees || [];
        this.employeeLoading = false;
        this.animateMetric('Total Employees', this.employees.length);
        this.refreshView();
      },
      error: () => {
        this.employees = [];
        this.employeeError = 'Employee data could not be loaded.';
        this.employeeLoading = false;
        this.refreshView();
      },
    });
  }

  loadProjects(): void {
    this.projectLoading = true;
    this.projectError = '';
    this.projectsService.getProjects().subscribe({
      next: (response) => {
        this.projects = response.data || [];
        this.loadProjectProgress(this.projects.slice(0, 5));
        this.refreshView();
      },
      error: () => {
        this.projects = [];
        this.projectProgress = [];
        this.projectError = 'Project data could not be loaded.';
        this.projectLoading = false;
        this.refreshView();
      },
    });
  }

  loadTasks(): void {
    this.taskLoading = true;
    this.taskError = '';
    this.taskAssignmentsService.getTasks().subscribe({
      next: (response) => this.setTasks(response.data),
      error: (error) => {
        if (error?.status === 403) {
          this.loadMyTasks();
          return;
        }
        this.handleTaskError();
      },
    });
  }

  private loadMyTasks(): void {
    this.taskAssignmentsService.getMyTasks().subscribe({
      next: (response) => this.setTasks(response.data),
      error: () => this.handleTaskError(),
    });
  }

  private setTasks(tasks: ApiTask[] | null | undefined): void {
    this.tasks = tasks || [];
    this.tasksCapturedAt = Date.now();
    this.taskLoading = false;
    this.animateMetric('Task Completion', this.taskCompletionRate);
    this.animateMetric('Open Tasks', this.openTasks.length);
    this.animateMetric('Active Timers', this.activeTimers.length);
    this.refreshView();
  }

  private handleTaskError(): void {
    this.tasks = [];
    this.taskError = 'Task data could not be loaded.';
    this.taskLoading = false;
    this.refreshView();
  }

  private loadProjectProgress(projects: Project[]): void {
    if (!projects.length) {
      this.projectProgress = [];
      this.projectLoading = false;
      this.refreshView();
      return;
    }

    const requests = projects.map((project) => {
      if (!project._id) return of({ project, summary: null });
      return this.projectsService.getProjectTaskSummary(project._id).pipe(
        catchError(() => of({ success: false, data: null })),
        map((response) => ({ project, summary: response.data })),
      );
    });

    forkJoin(requests).subscribe({
      next: (items) => {
        this.projectProgress = items.map(({ project, summary }) => ({
          project,
          summary,
          progress: this.calculateProgress(summary),
        }));
        this.projectLoading = false;
        this.animateMetric('Active Projects', this.activeProjects.length);
        this.refreshView();
      },
      error: () => {
        this.projectProgress = projects.map((project) => ({ project, summary: null, progress: 0 }));
        this.projectLoading = false;
        this.refreshView();
      },
    });
  }

  private calculateProgress(summary: ProjectTaskSummary | null): number {
    const total = summary?.taskCounts.total || 0;
    if (!total) return 0;
    return Math.min(100, Math.round(((summary?.taskCounts.completed || 0) / total) * 100));
  }

  private describeService(code: string, category: string): string {
    if (code.includes('ATTENDANCE')) return 'Check in, monitor shifts, and review logs.';
    if (code.includes('LEAVE')) return 'Apply for leave, balances, and approvals.';
    if (code.includes('EMPLOYEE')) return 'Directory, onboarding, and team profiles.';
    if (code.includes('PROJECT')) return 'Milestones, teams, and delivery progress.';
    if (code.includes('TASK')) return 'Assignments, live timers, and deadlines.';
    if (code.includes('PAYROLL') || code.includes('SALARY')) return 'Salary structures, templates, and payslips.';
    if (code.includes('DEPARTMENT') || code.includes('TEAM')) return 'Org structure and team hierarchy.';
    if (code.includes('SUPPORT')) return 'Helpdesk tickets and workspace requests.';
    return `Open ${category.toLowerCase()} workspace tools.`;
  }

  private toDayKey(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private shortDayLabel(dayKey: string): string {
    const parsed = new Date(`${dayKey}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return dayKey;
    return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  }

  projectStatus(project: Project): string {
    return project.status.replace('-', ' ');
  }

  projectDeadlineState(project: Project): 'normal' | 'soon' | 'overdue' {
    if (project.status === 'completed' || project.status === 'cancelled') return 'normal';
    const due = this.parseDate(project.deliveryDate);
    if (!due) return 'normal';
    const days = Math.ceil((due.getTime() - Date.now()) / 86_400_000);
    if (days < 0) return 'overdue';
    return days <= 7 ? 'soon' : 'normal';
  }

  taskAssignee(task: ApiTask): string {
    if (typeof task.assignedTo === 'string') return 'Team member';
    return task.assignedTo.name || task.assignedTo.officialEmail || task.assignedTo.personalEmail || 'Team member';
  }

  taskInitials(task: ApiTask): string {
    return this.initials(this.taskAssignee(task));
  }

  taskProject(task: ApiTask): string {
    if (typeof task.projectId === 'string') return 'Assigned project';
    return task.projectId.projectName || 'Assigned project';
  }

  elapsedTime(task: ApiTask): string {
    const usedMilliseconds = Math.max(0, Number(task.timing?.usedMinutes || 0) * 60_000);
    const isRunning = Boolean(task.timing?.isTimerRunning ?? task.status === 'in-progress');
    const runningMilliseconds = isRunning ? Math.max(0, this.now - this.tasksCapturedAt) : 0;
    const totalSeconds = Math.floor((usedMilliseconds + runningMilliseconds) / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${this.pad(hours)}:${this.pad(minutes)}:${this.pad(seconds)}`;
  }

  initials(value: string): string {
    return value
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'TM';
  }

  displayedMetricValue(metric: DashboardMetric): number {
    return this.displayedValues[metric.label] ?? metric.value;
  }

  isOverdue(date: string): boolean {
    const parsed = this.parseDate(date);
    return Boolean(parsed && parsed.getTime() < Date.now());
  }

  private pad(value: number): string {
    return value.toString().padStart(2, '0');
  }

  private dateValue(value: string): number {
    return this.parseDate(value)?.getTime() || Number.MAX_SAFE_INTEGER;
  }

  private parseDate(value: string): Date | null {
    if (!value) return null;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  private animateMetric(label: string, target: number): void {
    if (typeof requestAnimationFrame === 'undefined' || target <= 0) {
      this.displayedValues[label] = target;
      return;
    }

    const existingFrame = this.animationFrames.get(label);
    if (existingFrame) cancelAnimationFrame(existingFrame);

    const startValue = this.displayedValues[label] || 0;
    const startedAt = performance.now();
    const duration = 420;
    const tick = (timestamp: number) => {
      const progress = Math.min(1, (timestamp - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      this.displayedValues[label] = Math.round(startValue + (target - startValue) * eased);
      this.refreshView();

      if (progress < 1) {
        this.animationFrames.set(label, requestAnimationFrame(tick));
      } else {
        this.animationFrames.delete(label);
      }
    };

    this.animationFrames.set(label, requestAnimationFrame(tick));
  }

  private refreshView(): void {
    if (!this.destroyed) this.cdr.detectChanges();
  }
}
