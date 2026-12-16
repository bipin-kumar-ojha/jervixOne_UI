import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { Employee } from '../../../../organizations/employees/employee.model';
import { Department } from '../../../../organizations/departments/department.model';
import { EmployeesService } from '../../../../organizations/employees/employees.service';
import { DepartmentsService } from '../../../../organizations/departments/departments.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProjectAssignmentService } from '../../project-assignment.service';
import { ProjectsService } from '../../projects.service';
import { AlertService } from '../../../../../core/services/alert.service';

@Component({
  selector: 'app-project-assign',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './project-assign.html',
  styleUrls: ['./project-assign.scss'],
})
export class ProjectAssignComponent implements OnInit {
  @Input() projectName: string = '';
  @Input() close: () => void = () => {};
  @Input() projectId: string = '';
  assigneeType: 'all' | 'dept' = 'all';
  selectedDepartmentId: string = '';

  employees: Employee[] = [];
  departments: Department[] = [];
  filteredEmployees: Employee[] = [];

  selectedEmployeeIds: string[] = [];

  constructor(
    private employeesService: EmployeesService,
    private departmentsService: DepartmentsService,
    private projectAssignmentService: ProjectAssignmentService,
    private projectService : ProjectsService,
    private cdr: ChangeDetectorRef,
    private alerts: AlertService,
  ) {}

  ngOnInit() {
    this.employeesService.getEmployees().subscribe((emps) => {
      this.employees = emps;
      this.cdr.detectChanges();
    });

    this.departmentsService.getDepartments().subscribe((depts) => {
      this.departments = depts;
      this.cdr.detectChanges();
    });
  }

  onAssigneeTypeChange() {
    if (this.assigneeType === 'all') {
      this.selectedDepartmentId = '';
    }

    this.selectedEmployeeIds = [];
  }

  onDepartmentChange() {
    this.selectedEmployeeIds = [];
  }

  getVisibleEmployees() {
    if (this.assigneeType === 'all') {
      return this.employees;
    }

    if (!this.selectedDepartmentId) {
      return [];
    }

    const selectedDepartment = this.departments.find(
      (dept) => dept._id === this.selectedDepartmentId,
    );

    return this.employees.filter((employee) =>
      this.isEmployeeInDepartment(employee, this.selectedDepartmentId, selectedDepartment?.name),
    );
  }

  private isEmployeeInDepartment(employee: Employee, departmentId: string, departmentName = '') {
    const employeeDepartment = (employee as any).department;

    if (!employeeDepartment) {
      return false;
    }

    if (typeof employeeDepartment === 'string') {
      return employeeDepartment === departmentId || employeeDepartment === departmentName;
    }

    return (
      employeeDepartment._id === departmentId ||
      employeeDepartment.id === departmentId ||
      employeeDepartment.name === departmentName
    );
  }

  isEmployeeSelected(employeeId: string) {
    return this.selectedEmployeeIds.includes(employeeId);
  }

  toggleEmployee(employeeId: string) {
    if (this.isEmployeeSelected(employeeId)) {
      this.selectedEmployeeIds = this.selectedEmployeeIds.filter((id) => id !== employeeId);
      return;
    }

    this.selectedEmployeeIds = [...this.selectedEmployeeIds, employeeId];
  }

  getSelectedEmployees() {
    return this.employees.filter((employee) => this.selectedEmployeeIds.includes(employee._id));
  }

  removeEmployee(employeeId: string) {
    this.selectedEmployeeIds = this.selectedEmployeeIds.filter((id) => id !== employeeId);
  }

  assignProject() {
    if (
      (this.assigneeType === 'all' && !this.selectedEmployeeIds.length) ||
      (this.assigneeType === 'dept' && !this.selectedDepartmentId)
    ) {
      return;
    }

    const payload: any = {
      assignType: this.assigneeType === 'all' ? 'employees' : 'department',
    };

    if (this.assigneeType === 'all') {
      payload.employeeIds = this.selectedEmployeeIds;
    }

    if (this.assigneeType === 'dept') {
      payload.departmentId = this.selectedDepartmentId;
    }

    this.projectAssignmentService.assignProject(this.projectId, payload).subscribe({
      next: () => {
        void this.alerts.success('Project assigned', 'The project was assigned successfully.');
        this.close();
      },
      error: (err) => {
        void this.alerts.error('Assignment failed', this.alerts.messageFrom(err, 'The project could not be assigned.'));
      },
    });
  }
}
