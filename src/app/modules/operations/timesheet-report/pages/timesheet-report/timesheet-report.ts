import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  ApiTask,
  TaskAssignmentsService,
} from '../../../components/task-assignments/task-assignments.service';
import { ReportSummary } from '../../components/report-summary/report-summary';

interface TimesheetRow {
  id: string;
  task: string;
  employee: string;
  project: string;
  status: string;
  date: string | null;
  estimatedMinutes: number;
  loggedMinutes: number;
}

type ReportPeriod = 'daily' | 'weekly' | 'monthly';

interface ChartPoint {
  key: string;
  label: string;
  minutes: number;
}

interface EmployeeChart {
  employee: string;
  totalMinutes: number;
  points: ChartPoint[];
}

@Component({
  selector: 'app-timesheet-report',
  standalone: true,
  imports: [CommonModule, ReportSummary],
  templateUrl: './timesheet-report.html',
  styleUrl: './timesheet-report.scss',
})
export class TimesheetReport implements OnInit {
  private taskService = inject(TaskAssignmentsService);

  readonly rows = signal<TimesheetRow[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly searchTerm = signal('');
  readonly statusFilter = signal('all');
  readonly selectedEmployee = signal('all');
  readonly reportPeriod = signal<ReportPeriod>('daily');

  readonly filteredRows = computed(() => {
    const search = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();
    return this.rows().filter((row) => {
      const matchesSearch =
        !search ||
        row.task.toLowerCase().includes(search) ||
        row.employee.toLowerCase().includes(search) ||
        row.project.toLowerCase().includes(search);
      return matchesSearch && (status === 'all' || row.status === status);
    });
  });

  readonly totalEstimatedMinutes = computed(() =>
    this.filteredRows().reduce((total, row) => total + row.estimatedMinutes, 0),
  );
  readonly totalLoggedMinutes = computed(() =>
    this.filteredRows().reduce((total, row) => total + row.loggedMinutes, 0),
  );
  readonly completedTasks = computed(
    () => this.filteredRows().filter((row) => row.status === 'completed').length,
  );
  readonly employees = computed(() =>
    [...new Set(this.rows().map((row) => row.employee))].sort((a, b) => a.localeCompare(b)),
  );
  readonly employeeCharts = computed<EmployeeChart[]>(() => {
    const periods = this.buildPeriods(this.reportPeriod());
    const selectedEmployee = this.selectedEmployee();
    const employees =
      selectedEmployee === 'all' ? this.employees() : [selectedEmployee];

    return employees.map((employee) => {
      const employeeRows = this.filteredRows().filter((row) => row.employee === employee);
      const points = periods.map((period) => ({
        ...period,
        minutes: employeeRows
          .filter((row) => this.periodKey(row.date, this.reportPeriod()) === period.key)
          .reduce((total, row) => total + row.loggedMinutes, 0),
      }));

      return {
        employee,
        points,
        totalMinutes: points.reduce((total, point) => total + point.minutes, 0),
      };
    });
  });
  readonly chartMaxMinutes = computed(() =>
    Math.max(
      ...this.employeeCharts().flatMap((chart) => chart.points.map((point) => point.minutes)),
      60,
    ),
  );

  ngOnInit(): void {
    this.loadReport();
  }

  loadReport(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.taskService.getTasks().subscribe({
      next: (response) => this.setTasks(response.data || []),
      error: (error) => {
        if (error?.status === 403) {
          this.loadMyReport();
          return;
        }
        this.handleLoadError();
      },
    });
  }

  updateSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  updateStatus(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
  }

  updateEmployee(event: Event): void {
    this.selectedEmployee.set((event.target as HTMLSelectElement).value);
  }

  setReportPeriod(period: ReportPeriod): void {
    this.reportPeriod.set(period);
  }

  barHeight(minutes: number): number {
    if (!minutes) return 0;
    return Math.max((minutes / this.chartMaxMinutes()) * 100, 5);
  }

  formatMinutes(minutes: number): string {
    const safeMinutes = Math.max(Math.round(minutes || 0), 0);
    return `${Math.floor(safeMinutes / 60)}h ${safeMinutes % 60}m`;
  }

  formatVariance(row: TimesheetRow): string {
    const difference = row.estimatedMinutes - row.loggedMinutes;
    return `${difference < 0 ? '+' : ''}${this.formatMinutes(Math.abs(difference))}`;
  }

  private loadMyReport(): void {
    this.taskService.getMyTasks().subscribe({
      next: (response) => this.setTasks(response.data || []),
      error: () => this.handleLoadError(),
    });
  }

  private setTasks(tasks: ApiTask[]): void {
    this.rows.set(tasks.map((task) => this.toRow(task)));
    this.loading.set(false);
  }

  private handleLoadError(): void {
    this.rows.set([]);
    this.errorMessage.set('Unable to load the timesheet report right now.');
    this.loading.set(false);
  }

  private toRow(task: ApiTask): TimesheetRow {
    const project = task.projectId;
    const employee = task.assignedTo;
    const estimatedMinutes = Math.max(
      Number(task.timing?.estimatedMinutes ?? Number(task.estimatedHours || 0) * 60),
      0,
    );
    const loggedMinutes = Math.max(
      Number(task.timing?.usedMinutes ?? Number(task.actualHours || 0) * 60),
      0,
    );

    return {
      id: task._id,
      task: task.title,
      employee:
        typeof employee === 'string'
          ? 'Employee'
          : employee.name || employee.officialEmail || employee.personalEmail || 'Employee',
      project:
        typeof project === 'string' ? 'Project' : project.projectName || 'Project',
      status: String(task.status || 'assigned').trim().toLowerCase(),
      date: task.completedAt || task.startedAt || task.dueDate || null,
      estimatedMinutes,
      loggedMinutes,
    };
  }

  private buildPeriods(period: ReportPeriod): Array<{ key: string; label: string }> {
    const count = period === 'daily' ? 7 : period === 'weekly' ? 8 : 6;
    const today = new Date();

    return Array.from({ length: count }, (_, index) => {
      const offset = count - index - 1;
      const date = new Date(today);
      if (period === 'daily') date.setDate(today.getDate() - offset);
      if (period === 'weekly') date.setDate(today.getDate() - offset * 7);
      if (period === 'monthly') date.setMonth(today.getMonth() - offset, 1);

      return {
        key: this.periodKey(date.toISOString(), period),
        label: this.periodLabel(date, period),
      };
    });
  }

  private periodKey(value: string | null, period: ReportPeriod): string {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';

    if (period === 'monthly') {
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    }

    if (period === 'weekly') {
      const weekStart = new Date(date);
      const day = (weekStart.getDay() + 6) % 7;
      weekStart.setDate(weekStart.getDate() - day);
      return this.localDateKey(weekStart);
    }

    return this.localDateKey(date);
  }

  private periodLabel(date: Date, period: ReportPeriod): string {
    if (period === 'monthly') {
      return date.toLocaleDateString(undefined, { month: 'short', year: '2-digit' });
    }
    if (period === 'weekly') {
      const weekStart = new Date(date);
      const day = (weekStart.getDay() + 6) % 7;
      weekStart.setDate(weekStart.getDate() - day);
      return weekStart.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    }
    return date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' });
  }

  private localDateKey(date: Date): string {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0'),
    ].join('-');
  }
}
