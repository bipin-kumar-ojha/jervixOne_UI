import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../../../../core/services/auth.service';
import { UserProfileService } from '../../user-profile.service';
import { applyDefaultAvatar, getAvatarUrl } from '../../../../../core/utils/avatar.util';

interface ProfileField { label: string; key: string; type?: 'date' | 'currency' | 'boolean'; }
interface ProfileSection { title: string; fields: ProfileField[]; }

@Component({
  selector: 'app-user-profile', standalone: true, imports: [CommonModule],
  templateUrl: './user-profile.html', styleUrl: './user-profile.scss'
})
export class UserProfile implements OnInit {
  private auth = inject(AuthService);
  private service = inject(UserProfileService);
  readonly user = signal<any>(this.auth.getUser());
  readonly profile = signal<any>(null);
  readonly loading = signal(true);
  readonly employeeNotFound = signal(false);
  readonly roleName = computed(() => {
    const role = this.user()?.role;
    return (typeof role === 'string' ? role : role?.name || '').trim();
  });
  readonly isSuperAdmin = computed(() => this.roleName().replace(/[\s_-]/g, '').toLowerCase() === 'superadmin');
  readonly displayName = computed(() => this.profile()?.name || this.user()?.name || 'User');
  readonly displayEmail = computed(() => this.profile()?.officialEmail || this.profile()?.email || this.user()?.email || '');
  readonly avatarUrl = computed(() => getAvatarUrl(this.profile()));

  useDefaultAvatar(event: Event): void {
    applyDefaultAvatar(event, this.profile()?.gender);
  }

  readonly adminSections: ProfileSection[] = [
    { title: 'Account information', fields: [
      { label: 'Administrator name', key: 'name' }, { label: 'Email address', key: 'email' },
      { label: 'Role', key: 'role.name' }, { label: 'Account active', key: 'isActive', type: 'boolean' },
      { label: 'Registered on', key: 'createdAt', type: 'date' }, { label: 'Last updated', key: 'updatedAt', type: 'date' }
    ]},
    { title: 'Organization registration', fields: [
      { label: 'Organization name', key: 'organization.name' }, { label: 'Organization code', key: 'organization.orgCode' },
      { label: 'Plan', key: 'organization.plan' }, { label: 'Subscription status', key: 'organization.subscriptionStatus' },
      { label: 'Organization ID', key: 'organization.id' }
    ]}
  ];

  readonly employeeSections: ProfileSection[] = [
    { title: 'Personal information', fields: [
      { label: 'Full name', key: 'name' }, { label: 'Personal email', key: 'personalEmail' },
      { label: 'Official email', key: 'officialEmail' }, { label: 'Phone', key: 'phone' },
      { label: 'Date of birth', key: 'dob', type: 'date' }, { label: 'Gender', key: 'gender' },
      { label: 'Marital status', key: 'maritalStatus' }, { label: 'Nationality', key: 'nationality' },
      { label: 'Permanent address', key: 'permanentAddress' }, { label: 'Current address', key: 'currentAddress' }
    ]},
    { title: 'Employment details', fields: [
      { label: 'Employee ID', key: 'employeeId' }, { label: 'Role', key: 'role.name' },
      { label: 'Department', key: 'department.name' }, { label: 'Designation', key: 'designation.name' },
      { label: 'Reporting manager', key: 'manager.name' }, { label: 'Date of joining', key: 'dateOfJoining', type: 'date' },
      { label: 'Employment type', key: 'employmentType' }, { label: 'Probation period', key: 'probationPeriod' },
      { label: 'Status', key: 'status' }
    ]},
    { title: 'Identity and statutory details', fields: [
      { label: 'PAN', key: 'pan' }, { label: 'Aadhaar', key: 'aadhaar' }, { label: 'Passport', key: 'passport' },
      { label: 'Driving licence', key: 'drivingLicense' }, { label: 'UAN', key: 'uan' },
      { label: 'PF declaration', key: 'pfDeclaration' }, { label: 'ESI form', key: 'esiForm' },
      { label: 'Professional tax', key: 'professionalTax' }, { label: 'Nominee details', key: 'nomineeDetails' }
    ]},
    { title: 'Bank and compensation', fields: [
      { label: 'Salary', key: 'salary', type: 'currency' }, { label: 'Salary structure', key: 'salaryStructure' },
      { label: 'Bank name', key: 'bankName' }, { label: 'Account number', key: 'accountNumber' },
      { label: 'IFSC', key: 'ifsc' }, { label: 'Branch', key: 'branchName' }
    ]},
    { title: 'Education and experience', fields: [
      { label: 'Highest qualification', key: 'highestQualification' }, { label: 'University / Board', key: 'university' },
      { label: 'Year of passing', key: 'yearOfPassing' }, { label: 'Certifications', key: 'certifications' },
      { label: 'Previous company', key: 'previousCompany' }, { label: 'Previous designation', key: 'previousDesignation' },
      { label: 'Previous duration', key: 'previousDuration' }, { label: 'Last drawn salary', key: 'lastDrawnSalary', type: 'currency' },
      { label: 'Reason for leaving', key: 'reasonForLeaving' }
    ]},
    { title: 'Emergency contact', fields: [
      { label: 'Contact name', key: 'emergencyContactName' }, { label: 'Relationship', key: 'emergencyRelationship' },
      { label: 'Phone', key: 'emergencyPhone' }, { label: 'Address', key: 'emergencyAddress' }
    ]}
  ];

  ngOnInit(): void {
    if (this.isSuperAdmin()) { this.profile.set(this.user()); this.loading.set(false); return; }
    this.service.loadEmployeeProfile().subscribe((employee) => {
      this.profile.set(employee || this.user()); this.employeeNotFound.set(!employee); this.loading.set(false);
    });
  }

  value(key: string): any { return key.split('.').reduce((value, part) => value?.[part], this.profile()); }
  hasValue(key: string): boolean { const value = this.value(key); return value !== null && value !== undefined && value !== ''; }
  displayValue(value: any): string {
    if (Array.isArray(value)) return value.join(', ');
    if (value && typeof value === 'object') return value.name || value.label || JSON.stringify(value);
    return String(value);
  }
}
