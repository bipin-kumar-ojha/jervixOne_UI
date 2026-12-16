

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
  OnDestroy,
} from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators, ReactiveFormsModule } from '@angular/forms';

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
import { AlertService } from '../../../../../core/services/alert.service';

@Component({
  selector: 'app-employee-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatCardModule, MatDatepickerModule, MatNativeDateModule],
  templateUrl: './employee-create.html',
  styleUrl: './employee-create.scss',
})
export class EmployeeCreate implements OnInit, OnChanges, OnDestroy {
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
  private alerts = inject(AlertService);
  private previewObjectUrl = '';
  existingProfileImageUrl = '';
  replacementPreviewUrl = '';
  submitting = false;
  serverError = '';
  readonly relationshipFields = new Set(['department', 'designation', 'manager', 'workLocationId']);
  readonly updateAllowlist = new Set([
    'name','personalEmail','officialEmail','phone','dob','gender','maritalStatus','nationality',
    'permanentAddress','currentAddress','pan','aadhaar','passport','drivingLicense','uan','employeeId',
    'department','designation','manager','role','dateOfJoining','employmentType','workLocationId',
    'probationPeriod','bankName','accountNumber','ifsc','branchName','highestQualification','university',
    'yearOfPassing','certifications','previousCompany','previousDesignation','previousDuration',
    'lastDrawnSalary','reasonForLeaving','emergencyContactName','emergencyRelationship','emergencyPhone',
    'emergencyAddress','pfDeclaration','esiForm','professionalTax','nomineeDetails','profileImage'
  ]);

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
      { type: 'select', name: 'maritalStatus', label: 'Marital Status', options: [ { label: 'Single', value: 'single' }, { label: 'Married', value: 'married' }, { label: 'Divorced', value: 'divorced' }, { label: 'Widowed', value: 'widowed' } ] },
      { type: 'text', name: 'nationality', label: 'Nationality', placeholder: 'Enter nationality' },
      { type: 'select', name: 'role', label: 'Role', options: [], required: true },
      { type: 'textarea', name: 'permanentAddress', label: 'Permanent Address', placeholder: 'Enter permanent address', required: true },
      { type: 'textarea', name: 'currentAddress', label: 'Current Address', placeholder: 'Enter current address' },
      { type: 'text', name: 'pan', label: 'PAN Number', placeholder: 'ABCDE1234F', required: true },
      { type: 'text', name: 'aadhaar', label: 'Aadhaar Number', placeholder: '1234-5678-9012', required: true },
      { type: 'text', name: 'passport', label: 'Passport Number', placeholder: 'P12345678' },
      { type: 'text', name: 'drivingLicense', label: 'Driving License', placeholder: 'DL123456789' },
    ],
    // 1: Employment
    [
      { type: 'select', name: 'department', label: 'Department' },
      { type: 'select', name: 'designation', label: 'Designation' },
      { type: 'select', name: 'manager', label: 'Reporting Manager' },
      { type: 'text', name: 'dateOfJoining', label: 'Date of Joining', placeholder: 'YYYY-MM-DD', required: true },
      { type: 'select', name: 'employmentType', label: 'Employment Type', options: [ { label: 'Full-time', value: 'full-time' }, { label: 'Contract', value: 'contract' }, { label: 'Intern', value: 'intern' } ], required: true },
      { type: 'number', name: 'probationPeriod', label: 'Probation Period (days)', placeholder: 'Enter Probation Period' },
      { type: 'text', name: 'uan', label: 'UAN (Universal Account Number)', placeholder: 'Enter UAN (if experienced)' },
      { type: 'text', name: 'employeeId', label: 'Employee ID', placeholder: 'EMP-001', required: true },
      { type: 'text', name: 'workLocationId', label: 'Work Location ID', placeholder: 'Optional location ID' },
    ],
    // 2: Bank Details
    [
      { type: 'text', name: 'bankName', label: 'Bank Name', placeholder: 'Enter Bank Name' },
      { type: 'text', name: 'accountNumber', label: 'Account Number', placeholder: 'Enter Account Number' },
      { type: 'text', name: 'ifsc', label: 'IFSC Code', placeholder: 'Enter IFSC Code' },
      { type: 'text', name: 'branchName', label: 'Branch Name', placeholder: 'Enter Branch Name' },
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
        validators.push(...this.validatorsFor(field.name));
        group[field.name] = ['', validators];
      }
    });
    this.form = this.fb.group(group);
  }

  ngOnDestroy(): void {
    this.revokePreviewUrl();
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
        this.managers = (data || []).filter((emp: any) => emp._id !== this.employee?._id).map((emp: any) => ({ label: emp.name, value: emp._id }));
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

    const currentImage = typeof this.employee.profileImage === 'string' ? this.employee.profileImage : this.employee.profileImage?.url;
    if (currentImage) {
      this.existingProfileImageUrl = currentImage;
      this.previewUrls = {
        ...this.previewUrls,
        profileImage: currentImage,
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

  buildEmployeePayload(): FormData | Record<string, unknown> {
    const formValue = this.form.getRawValue();
    const fullName = [formValue.name, formValue.lastName]
      .filter((value) => String(value || '').trim())
      .join(' ');

    const payload: Record<string, unknown> = {};
    Object.keys(formValue).forEach((key) => {
      if (key === 'profileImage' || key === 'lastName') return;
      if (this.isEditMode && !this.updateAllowlist.has(key)) return;
      if (this.isEditMode && key === 'role' && !this.permissionService.has('roles.update')) return;
      let value: unknown = key === 'name' ? fullName : formValue[key];
      if (key === 'personalEmail' || key === 'officialEmail') value = String(value || '').trim().toLowerCase();
      if (key === 'employeeId' || key === 'pan' || key === 'ifsc') value = String(value || '').trim().toUpperCase();
      if (key === 'aadhaar') value = String(value || '').replace(/\D/g, '');
      if (this.relationshipFields.has(key)) value = value ? String(value) : null;
      if (value !== undefined && (value !== '' || this.isEditMode)) payload[key] = value;
    });

    const image = this.selectedFiles['profileImage'];
    if (!image) return payload;

    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      if (value === undefined) return;
      formData.append(key, value === null ? '' : this.formatPayloadValue(value));
    });
    formData.append('profileImage', image);
    return formData;
  }

  onFileChange(event: any, fieldName: string) {
    const file = event.target.files[0];
    if (file) {
      this.revokePreviewUrl();
      this.selectedFiles[fieldName] = file;
      this.form.get(fieldName)?.markAsDirty();
      this.previewLoading = {
        ...this.previewLoading,
        [fieldName]: true
      };
      this.cdr.detectChanges();
      this.previewObjectUrl = URL.createObjectURL(file);
      this.replacementPreviewUrl = this.previewObjectUrl;
      this.previewUrls = { ...this.previewUrls, [fieldName]: this.previewObjectUrl };
      this.previewLoading = { ...this.previewLoading, [fieldName]: false };
      this.cdr.detectChanges();
    }
  }

  prevStep() {
    if (this.step > 0) this.step--;
  }

  nextStep() {
    if (this.step < this.steps.length - 1) this.step++;
  }

  async submit() {
    const requiredPermission = this.isEditMode ? 'employee.update' : 'employee.create';
    if (!this.permissionService.has(requiredPermission)) return;

    this.serverError = '';
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    if (this.isEditMode && this.form.value.manager === this.employee._id) {
      this.form.get('manager')?.setErrors({ selfManager: true });
      return;
    }
    const emailChanged = this.isEditMode && String(this.form.value.officialEmail || '').trim().toLowerCase() !== String(this.employee.officialEmail || '').trim().toLowerCase();
    if (emailChanged && !await this.alerts.confirm('Change login email?', 'The employee login email will also change. No new password will be generated.', 'Update email')) return;
    const formData = this.buildEmployeePayload();
    this.submitting = true;
    const request$ = this.isEditMode
      ? this.service.updateEmployee(this.employee._id, formData)
      : this.service.createEmployee(formData);

    request$.subscribe({
      next: (response: any) => {
        this.submitting = false;
        const emailStatus = response?.data?.account?.emailStatus;
        const sheetStatus = response?.data?.account?.sheetStatus;
        if (emailStatus && !['sent','success'].includes(String(emailStatus).toLowerCase())) void this.alerts.warning('Employee created', 'The welcome email could not be sent.');
        if (sheetStatus && !['stored','success'].includes(String(sheetStatus).toLowerCase())) void this.alerts.warning('Employee created', 'Google Sheets credential storage failed.');
        this.revokePreviewUrl();
        this.created.emit();
        this.close.emit();
      },
      error: (error: any) => {
        this.submitting = false;
        this.serverError = this.alerts.messageFrom(error, 'Unable to save employee.');
        this.mapServerFieldErrors(error);
        if (this.isEditMode && this.existingProfileImageUrl) {
          this.revokePreviewUrl();
          this.previewUrls = { ...this.previewUrls, profileImage: this.existingProfileImageUrl };
        }
      }
    });
  }

  shouldShowField(field: FormField): boolean {
    return field.name !== 'role' || !this.isEditMode || (this.permissionService.has('employee.update') && this.permissionService.has('roles.update'));
  }

  errorFor(name: string): string {
    const control = this.form.get(name);
    if (!control?.errors) return '';
    if (control.errors['server']) return control.errors['server'];
    if (control.errors['selfManager']) return 'An employee cannot be their own manager.';
    if (control.errors['required']) return 'This field is required.';
    if (control.errors['email']) return 'Enter a valid email address.';
    if (control.errors['pattern']) return `Enter a valid ${name === 'pan' ? 'PAN' : name === 'aadhaar' ? 'Aadhaar number' : name === 'ifsc' ? 'IFSC code' : 'phone number'}.`;
    if (control.errors['min']) return 'Value must be zero or greater.';
    if (control.errors['minYear'] || control.errors['maxYear']) return 'Year must be between 1900 and 2200.';
    return 'Enter a valid value.';
  }

  private validatorsFor(name: string) {
    const phone = /^\+?[0-9][0-9\s()-]{7,19}$/;
    const validators: any[] = [];
    if (name === 'personalEmail' || name === 'officialEmail') validators.push(Validators.email);
    if (name === 'pan') validators.push(Validators.pattern(/^[A-Za-z]{5}[0-9]{4}[A-Za-z]$/));
    if (name === 'aadhaar') validators.push((control: AbstractControl): ValidationErrors | null => !control.value || /^\d{12}$/.test(String(control.value).replace(/\D/g,'')) ? null : { pattern: true });
    if (name === 'ifsc') validators.push(Validators.pattern(/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/));
    if (name === 'phone' || name === 'emergencyPhone') validators.push(Validators.pattern(phone));
    if (name === 'probationPeriod' || name === 'lastDrawnSalary') validators.push(Validators.min(0));
    if (name === 'yearOfPassing') validators.push(Validators.min(1900), Validators.max(2200));
    if (name === 'dob' || name === 'dateOfJoining') validators.push((control: AbstractControl): ValidationErrors | null => !control.value || !Number.isNaN(new Date(control.value).getTime()) ? null : { date: true });
    if (name === 'gender') validators.push(this.allowedValue(['male','female','other']));
    if (name === 'maritalStatus') validators.push(this.allowedValue(['single','married','divorced','widowed']));
    if (name === 'employmentType') validators.push(this.allowedValue(['full-time','part-time','contract','intern']));
    return validators;
  }

  private allowedValue(values: string[]) {
    return (control: AbstractControl): ValidationErrors | null => !control.value || values.includes(control.value) ? null : { option: true };
  }

  private mapServerFieldErrors(error: any): void {
    const details = error?.error?.errors || error?.error?.fieldErrors || {};
    if (Array.isArray(details)) {
      details.forEach((item: any) => item?.field && this.form.get(item.field)?.setErrors({ server: item.message || 'Invalid value.' }));
    } else {
      Object.entries(details).forEach(([field, message]) => this.form.get(field)?.setErrors({ server: String(message) }));
    }
    const message = String(error?.error?.message || '').toLowerCase();
    const inferredField = message.includes('official email') || message.includes('user email') ? 'officialEmail'
      : message.includes('employeeid') || message.includes('employee id') ? 'employeeId'
      : message.includes('manager') ? 'manager'
      : message.includes('department') ? 'department'
      : message.includes('designation') ? 'designation'
      : message.includes('role') ? 'role' : '';
    if (inferredField && !this.form.get(inferredField)?.errors?.['server']) {
      this.form.get(inferredField)?.setErrors({ server: error?.error?.message || 'Invalid value.' });
    }
  }

  private revokePreviewUrl(): void {
    if (this.previewObjectUrl) URL.revokeObjectURL(this.previewObjectUrl);
    this.previewObjectUrl = '';
    this.replacementPreviewUrl = '';
  }
}
