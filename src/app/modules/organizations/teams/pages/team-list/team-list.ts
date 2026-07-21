import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

import { TeamsService } from '../../teams.service';
import { EmployeesService } from '../../../employees/employees.service';
import { DepartmentsService } from '../../../departments/departments.service';

import { Teams } from '../../teams.model';
import { Employee } from '../../../employees/employee.model';
import { FormField } from '../../../../../core/models/form-field.model';

import { DynamicFormModalComponent } from '../../../../../shared/dynamic-form-modal/dynamic-form-modal';

@Component({
  selector: 'app-team-list',
  standalone: true,
  imports: [CommonModule, DynamicFormModalComponent],
  templateUrl: './team-list.html',
  styleUrl: './team-list.scss',
})
export class TeamList implements OnInit {

  private service = inject(TeamsService);
  private employeeService = inject(EmployeesService);
  private departmentService = inject(DepartmentsService);

  teams = signal<Teams[]>([]);
  totalTeamMembers = computed(() =>
    this.teams().reduce((total, team) => total + (team.members?.length || 0), 0),
  );
  teamsWithLeads = computed(
    () =>
      this.teams().filter((team) => {
        const lead: unknown = team.teamLead;
        if (typeof lead === 'string') return Boolean(lead.trim());
        if (!lead || typeof lead !== 'object') return false;

        const leadRecord = lead as { _id?: string; name?: string };
        return Boolean(leadRecord._id || leadRecord.name);
      }).length,
  );
  employees = signal<Employee[]>([]);

  loading = signal(false);
  showAddTeam = signal(false);

  teamFields: FormField[] = [
  {
    type: 'text',
    name: 'teamName',
    label: 'Team Name',
    placeholder: 'Enter Team Name',
    required: true,
  },
  {
    type: 'select',
    name: 'department',
    label: 'Department',
    placeholder: 'Select Department',
    required: true,
    options: [],
  },
  {
    type: 'select',
    name: 'teamLead',
    label: 'Team Lead',
    placeholder: 'Select Team Lead',
    required: true,
    options: [],
  },
  {
    type: 'multiselect',
    name: 'members',
    label: 'Members',
    placeholder: 'Select Members',
    required: false,
    options: [],
  },
];

  ngOnInit(): void {
    this.fetchTeams();
  }

  /*
  -----------------------------
  FETCH DEPARTMENTS
  -----------------------------
  */
  getDepartments(): void {
    this.departmentService.getDepartments().subscribe({
      next: (data) => {

        const departmentOptions = (data || []).map((dept: any) => ({
          label: dept.name,
          value: dept._id,
        }));

        this.teamFields = this.teamFields.map((field) => {
          if (field.name === 'department') {
            return {
              ...field,
              options: departmentOptions,
            };
          }

          return field;
        });
      },

      error: (err) => {
        console.error('Failed to fetch departments:', err);
      },
    });
  }

  /*
  -----------------------------
  FETCH EMPLOYEES
  -----------------------------
  */
  getEmployees(): void {
    this.employeeService.getEmployees().subscribe({
      next: (data) => {
        this.employees.set(data || []);

        const memberOptions = (data || []).map((emp: any) => ({
          label: emp.name,
          value: emp._id,
        }));

        const managerOptions = (data || [])
          .filter((emp: any) =>
            emp.designation?.name?.toLowerCase() === 'team lead'
          )
          .map((emp: any) => ({
            label: emp.name,
            value: emp._id,
          }));

        this.teamFields = this.teamFields.map((field) => {

          if (field.name === 'members') {
            return {
              ...field,
              options: memberOptions,
            };
          }

          if (field.name === 'teamLead') {
            return {
              ...field,
              options: managerOptions,
            };
          }

          return field;
        });
      },

      error: (err) => {
        console.error('Failed to fetch employees:', err);
        this.employees.set([]);
      },
    });
  }

  /*
  -----------------------------
  FETCH TEAMS
  -----------------------------
  */
  fetchTeams(): void {
    this.loading.set(true);

    this.service.getTeams().subscribe({
      next: (data) => {
        this.teams.set(data || []);
        this.loading.set(false);
      },

      error: (err) => {
        console.error('Failed to fetch teams:', err);
        this.teams.set([]);
        this.loading.set(false);
      },
    });
  }

  /*
  -----------------------------
  OPEN MODAL
  -----------------------------
  */
  openAddTeamModal(): void {
    this.getEmployees();
    this.getDepartments();
    this.showAddTeam.set(true);
  }

  /*
  -----------------------------
  CLOSE MODAL
  -----------------------------
  */
  closeAddTeamModal(): void {
    this.showAddTeam.set(false);
  }

  /*
  -----------------------------
  SUBMIT TEAM
  -----------------------------
  */
  onTeamSubmit(data: any): void {
    this.service.createTeam(data).subscribe({
      next: () => {
        this.closeAddTeamModal();
        this.fetchTeams();
      },

      error: (err) => {
        console.error('Failed to create team:', err);
      },
    });
  }
}
