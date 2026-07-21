

import {
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
  Output,
  EventEmitter,
  Input,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray, ReactiveFormsModule } from '@angular/forms';

import { CommonModule } from '@angular/common';
import { EmployeesService } from '../../employees.service';
import { DepartmentsService } from '../../../departments/departments.service';
import { DesignationService } from '../../../designations/designations.service';
import { RolesService } from '../../../../roles/services/roles.service';
import { FormField, FormOption } from '../../../../../core/models/form-field.model';
import { Role } from '../../../../../core/models/roles.model';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { PermissionService } from '../../../../../core/services/permission.service';

@Component({
  selector: 'app-employee-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatCardModule, MatDatepickerModule, MatNativeDateModule],
  templateUrl: './employee-create.html',
  styleUrl: './employee-create.scss',
})
export class EmployeeCreate implements OnInit, OnChanges {
  @Input() employee: any = null;
  @Input() mode: 'create' | 'edit' = 'create';
  @Output() close = new EventEmitter<void>();
  @Output() created = new EventEmitter<void>();
  private service = inject(EmployeesService);
  private departmentService = inject(DepartmentsService);
  private designationService = inject(DesignationService);
  private roleService = inject(RolesService);
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);
  private permissionService = inject(PermissionService);

  step = 0;
  steps = [
    'Basic Info',
    'Employment',
    'Bank Details',
    'Education',
    'Previous Job',
    'Emergency',
    'Statutory',
  ];

  // All fields, grouped by step
  fieldsByStep: FormField[][] = [
    // 0: Basic Info
    [
      { type: 'file', name: 'profileImage', label: 'Profile Photo' },
      { type: 'text', name: 'name', label: 'First Name', placeholder: 'Enter first name', required: true },
      { type: 'text', name: 'lastName', label: 'Last Name', placeholder: 'Enter last name', required: true },
      { type: 'email', name: 'personalEmail', label: 'Personal Email', placeholder: 'personal@email.com', required: true },
      { type: 'email', name: 'officialEmail', label: 'Official Email', placeholder: 'official@company.com', required: true },
      { type: 'tel', name: 'phone', label: 'Phone Number', placeholder: '+1 (555) 123-4567' },
      { type: 'text', name: 'dob', label: 'Date of Birth', placeholder: 'dd/mm/yyyy', required: true },
      { type: 'select', name: 'gender', label: 'Gender', options: [ { label: 'Male', value: 'male' }, { label: 'Female', value: 'female' }, { label: 'Other', value: 'other' } ], required: true },
      { type: 'select', name: 'maritalStatus', label: 'Marital Status', options: [ { label: 'Single', value: 'single' }, { label: 'Married', value: 'married' }, { label: 'Divorced', value: 'divorced' }, { label: 'Widowed', value: 'widowed' } ], required: true },
      { type: 'text', name: 'nationality', label: 'Nationality', placeholder: 'Enter nationality', required: true },
      { type: 'select', name: 'role', label: 'Role', options: [], required: true },
      { type: 'textarea', name: 'permanentAddress', label: 'Permanent Address', placeholder: 'Enter permanent address', required: true },
      { type: 'textarea', name: 'currentAddress', label: 'Current Address', placeholder: 'Enter current address', required: true },
      { type: 'text', name: 'pan', label: 'PAN Number', placeholder: 'ABCDE1234F', required: true },
      { type: 'text', name: 'aadhaar', label: 'Aadhaar Number', placeholder: '1234-5678-9012', required: true },
      { type: 'text', name: 'passport', label: 'Passport Number', placeholder: 'P12345678' },
      { type: 'text', name: 'drivingLicense', label: 'Driving License', placeholder: 'DL123456789' },
    ],
    // 1: Employment
    [
      { type: 'select', name: 'department', label: 'Department', required: true },
      { type: 'select', name: 'designation', label: 'Designation', required: true },
      { type: 'select', name: 'manager', label: 'Reporting Manager' },
      { type: 'text', name: 'dateOfJoining', label: 'Date of Joining', placeholder: 'YYYY-MM-DD', required: true },
      { type: 'select', name: 'employmentType', label: 'Employment Type', options: [ { label: 'Full-time', value: 'full-time' }, { label: 'Contract', value: 'contract' }, { label: 'Intern', value: 'intern' } ], required: true },
      { type: 'number', name: 'probationPeriod', label: 'Probation Period (days)', placeholder: 'Enter Probation Period' },
      { type: 'text', name: 'uan', label: 'UAN (Universal Account Number)', placeholder: 'Enter UAN (if experienced)' },
      { type: 'text', name: 'employeeId', label: 'Employee ID', placeholder: 'Generated by system' },
    ],
    // 2: Bank Details
    [
      { type: 'number', name: 'salary', label: 'Salary', placeholder: 'Enter Salary' },
      { type: 'text', name: 'bankName', label: 'Bank Name', placeholder: 'Enter Bank Name' },
      { type: 'text', name: 'accountNumber', label: 'Account Number', placeholder: 'Enter Account Number' },
      { type: 'text', name: 'ifsc', label: 'IFSC Code', placeholder: 'Enter IFSC Code' },
      { type: 'text', name: 'branchName', label: 'Branch Name', placeholder: 'Enter Branch Name' },
      { type: 'text', name: 'salaryStructure', label: 'Salary Structure (CTC breakdown)', placeholder: 'Enter CTC breakdown (optional)' },
    ],
    // 3: Education
    [
      { type: 'text', name: 'highestQualification', label: 'Highest Qualification', placeholder: 'Enter Highest Qualification' },
      { type: 'text', name: 'university', label: 'University / Board', placeholder: 'Enter University or Board' },
      { type: 'number', name: 'yearOfPassing', label: 'Year of Passing', placeholder: 'Enter Year of Passing' },
      { type: 'text', name: 'certifications', label: 'Certifications', placeholder: 'Enter Certifications (if any)' },
    ],
    // 4: Previous Job
    [
      { type: 'text', name: 'previousCompany', label: 'Previous Company Name(s)', placeholder: 'Enter Previous Company Name(s)' },
      { type: 'text', name: 'previousDesignation', label: 'Previous Designation', placeholder: 'Enter Previous Designation' },
      { type: 'text', name: 'previousDuration', label: 'Duration (From – To)', placeholder: 'Enter Duration' },
      { type: 'number', name: 'lastDrawnSalary', label: 'Last Drawn Salary', placeholder: 'Enter Last Drawn Salary' },
      { type: 'text', name: 'reasonForLeaving', label: 'Reason for Leaving', placeholder: 'Enter Reason for Leaving' },
    ],
    // 5: Emergency
    [
      { type: 'text', name: 'emergencyContactName', label: 'Emergency Contact Person Name', placeholder: 'Enter Contact Person Name' },
      { type: 'text', name: 'emergencyRelationship', label: 'Relationship', placeholder: 'Enter Relationship' },
      { type: 'tel', name: 'emergencyPhone', label: 'Emergency Phone Number', placeholder: 'Enter Phone Number' },
      { type: 'textarea', name: 'emergencyAddress', label: 'Emergency Address', placeholder: 'Enter Address' },
    ],
    // 6: Statutory
    [
      { type: 'text', name: 'pfDeclaration', label: 'PF Declaration (Form 11)', placeholder: 'Yes/No' },
      { type: 'text', name: 'esiForm', label: 'ESI Form (if applicable)', placeholder: 'Yes/No' },
      { type: 'text', name: 'professionalTax', label: 'Professional Tax details', placeholder: 'Enter Professional Tax details' },
      { type: 'textarea', name: 'nomineeDetails', label: 'Nominee Details (for PF/Gratuity)', placeholder: 'Enter Nominee Details' },
    ],
  ];

  form!: FormGroup;
  selectedFiles: { [key: string]: File } = {};
  previewUrls: { [key: string]: string } = {};
  previewLoading: { [key: string]: boolean } = {};
  departments: FormOption[] = [];
  designations: FormOption[] = [];
  managers: FormOption[] = [];
  roles: Role[] = [];

  ngOnInit(): void {
    this.initForm();
    this.loadDropdownData();
    this.patchEmployeeForm();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['employee'] || changes['mode']) && this.form) {
      this.patchEmployeeForm();
    }
  }

  initForm() {
    const group: any = {};
    this.fieldsByStep.flat().forEach(field => {
      if (field.type === 'file') {
        group[field.name] = [''];
      } else {
        const validators = [];
        if (field.required) validators.push(Validators.required);
        group[field.name] = ['', validators];
      }
    });
    this.form = this.fb.group(group);
  }

  loadDropdownData() {
    this.departmentService.getDepartments().subscribe({
      next: (data) => {
        this.departments = (data || []).map((dep: any) => ({ label: dep.name, value: dep._id }));
        this.updateFieldOptions('department', this.departments);
      }
    });
    this.designationService.getAllDesignations().subscribe({
      next: (data) => {
        this.designations = (data || []).map((des: any) => ({ label: des.name, value: des._id }));
        this.updateFieldOptions('designation', this.designations);
      }
    });
    this.service.getEmployees().subscribe({
      next: (data) => {
        this.managers = (data || []).map((emp: any) => ({ label: emp.name, value: emp._id }));
        this.updateFieldOptions('manager', this.managers);
      }
    });
    this.roleService.getRoles().subscribe({
      next: (res) => {
        this.roles = res.data ?? [];
        const roleOptions = this.roles
          .map(role => ({
            label: role.name,
            value: role._id || (role as any).id
          }))
          .filter(role => !!role.value);
        this.updateFieldOptions('role', roleOptions);
      },
      error: () => {
        this.roles = [];
        this.updateFieldOptions('role', []);
      }
    });
  }

  updateFieldOptions(fieldName: string, options: FormOption[]) {
    this.fieldsByStep.forEach(stepFields => {
      stepFields.forEach(field => {
        if (field.name === fieldName) {
          field.options = options;
        }
      });
    });
  }

  get isEditMode(): boolean {
    return this.mode === 'edit' && !!this.employee?._id;
  }

  private patchEmployeeForm(): void {
    if (!this.form || !this.employee) return;

    const nameParts = String(this.employee.name || '').trim().split(/\s+/);
    const firstName = nameParts.shift() || '';
    const lastName = nameParts.join(' ');

    this.form.patchValue({
      ...this.employee,
      name: firstName,
      lastName,
      dob: this.toDateValue(this.employee.dob),
      dateOfJoining: this.toDateValue(this.employee.dateOfJoining),
      department: this.getEntityId(this.employee.department),
      designation: this.getEntityId(this.employee.designation),
      manager: this.getEntityId(this.employee.manager),
      role: this.getEntityId(this.employee.role),
      profileImage: '',
    });

    if (this.employee.profileImage?.url) {
      this.previewUrls = {
        ...this.previewUrls,
        profileImage: this.employee.profileImage.url,
      };
    }

    this.cdr.detectChanges();
  }

  private getEntityId(value: any): string {
    if (!value) return '';
    return typeof value === 'string' ? value : value._id || value.id || value.value || '';
  }

  private toDateValue(value: any): Date | string {
    if (!value) return '';
    if (value instanceof Date) return value;

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date;
  }

  private formatPayloadValue(value: any): string {
    if (value instanceof Date) {
      return value.toISOString();
    }

    return String(value);
  }

  private buildEmployeePayload(): FormData {
    const formData = new FormData();
    const formValue = this.form.value;
    const fullName = [formValue.name, formValue.lastName]
      .filter((value) => String(value || '').trim())
      .join(' ');

    Object.keys(formValue).forEach(key => {
      if (key === 'profileImage' || key === 'lastName') return;

      const value = key === 'name' ? fullName : formValue[key];
      if (value !== undefined && value !== null && value !== '') {
        formData.append(key, this.formatPayloadValue(value));
      }
    });

    Object.keys(this.selectedFiles).forEach(key => {
      formData.append(key, this.selectedFiles[key]);
    });

    return formData;
  }

  onFileChange(event: any, fieldName: string) {
    const file = event.target.files[0];
    if (file) {
      this.selectedFiles[fieldName] = file;
      this.form.get(fieldName)?.markAsDirty();
      this.previewLoading = {
        ...this.previewLoading,
        [fieldName]: true
      };
      this.cdr.detectChanges();
      const reader = new FileReader();
      reader.onload = () => {
        this.previewUrls = {
          ...this.previewUrls,
          [fieldName]: reader.result as string
        };
        this.previewLoading = {
          ...this.previewLoading,
          [fieldName]: false
        };
        this.cdr.detectChanges();
      };
      reader.onerror = () => {
        this.previewLoading = {
          ...this.previewLoading,
          [fieldName]: false
        };
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
  }

  prevStep() {
    if (this.step > 0) this.step--;
  }

  nextStep() {
    if (this.step < this.steps.length - 1) this.step++;
  }

  submit() {
    const requiredPermission = this.isEditMode ? 'employee.update' : 'employee.create';
    if (!this.permissionService.has(requiredPermission)) return;

    if (this.form.invalid) return;
    const formData = this.buildEmployeePayload();
    const request$ = this.isEditMode
      ? this.service.updateEmployee(this.employee._id, formData)
      : this.service.createEmployee(formData);

    request$.subscribe({
      next: () => {
        this.created.emit();
        this.close.emit();
      },
      error: () => {
        // handle error
      }
    });
  }
}
