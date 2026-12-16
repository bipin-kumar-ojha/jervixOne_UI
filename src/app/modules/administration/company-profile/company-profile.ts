import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';
import { AlertService } from '../../../core/services/alert.service';
import { AuthService } from '../../../core/services/auth.service';
import { PermissionService } from '../../../core/services/permission.service';
import { CompanyLocation, CompanyProfileData } from './company-profile.model';
import { CompanyProfileService } from './company-profile.service';

@Component({
  selector: 'app-company-profile',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './company-profile.html',
  styleUrl: './company-profile.scss',
})
export class CompanyProfile implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly service = inject(CompanyProfileService);
  private readonly permissions = inject(PermissionService);
  private readonly alerts = inject(AlertService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly fb = inject(FormBuilder);

  organization: CompanyProfileData | null = null;
  loading = true;
  saving = false;
  error = '';
  profileFormError = '';
  dialog: '' | 'profile' | 'location' | 'branding' = '';
  editingLocation: CompanyLocation | null = null;

  readonly profileForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    displayName: ['', Validators.maxLength(100)],
    legalName: ['', Validators.maxLength(200)],
    industry: ['', Validators.maxLength(100)],
    companySize: [''],
    foundedYear: this.fb.control<number | null>(null),
    description: ['', Validators.maxLength(2000)],
    businessEmail: ['', Validators.email],
    phone: ['', Validators.maxLength(30)],
    website: ['', Validators.pattern(/^$|^https?:\/\/.+/i)],
    linkedIn: ['', Validators.pattern(/^$|^https?:\/\/.+/i)],
    registrationNumber: ['', Validators.maxLength(100)],
    gstNumber: ['', Validators.pattern(/^$|^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/i)],
    panNumber: ['', Validators.pattern(/^$|^[A-Z]{5}[0-9]{4}[A-Z]$/i)],
    legalStructure: ['', Validators.maxLength(100)],
  });
  readonly locationForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9_-]+$/)]],
    addressLine1: ['', [Validators.required, Validators.maxLength(200)]],
    addressLine2: ['', Validators.maxLength(200)],
    city: ['', [Validators.required, Validators.maxLength(100)]],
    state: ['', [Validators.required, Validators.maxLength(100)]],
    postalCode: ['', [Validators.required, Validators.maxLength(20)]],
    country: ['', [Validators.required, Validators.maxLength(100)]],
    phone: ['', Validators.maxLength(30)],
    email: ['', Validators.email],
    timezone: ['Asia/Kolkata', Validators.required],
    isHeadOffice: [false],
    status: ['active'],
  });
  readonly brandingForm = this.fb.nonNullable.group({
    primaryColor: ['#2457F5', Validators.pattern(/^#[0-9A-Fa-f]{6}$/)],
    darkColor: ['#14213D', Validators.pattern(/^#[0-9A-Fa-f]{6}$/)],
    lightColor: ['#F5F7FF', Validators.pattern(/^#[0-9A-Fa-f]{6}$/)],
  });

  ngOnInit(): void { this.loadOrganization(); }

  loadOrganization(): void {
    this.loading = true;
    this.error = '';
    this.auth.getMyOrganization().pipe(
      finalize(() => { this.loading = false; this.cdr.markForCheck(); }),
    ).subscribe({
      next: (response) => {
        const raw = response?.data?.organization ?? response?.data ?? response?.organization ?? response;
        this.organization = this.normalize(raw || {});
        this.loadLocations();
      },
      error: (error: HttpErrorResponse) => {
        this.organization = this.localOrganization();
        this.error = error.error?.message || 'Organization details could not be loaded.';
      },
    });
  }

  can(permission: string): boolean { return this.permissions.has(permission); }

  openProfileEdit(): void {
    if (!this.organization) return;
    this.profileFormError = '';
    const org = this.organization;
    this.profileForm.reset({
      name: org.name || '', displayName: org.displayName || '', legalName: org.legalName || '',
      industry: org.industry || '', companySize: org.companySize || '', foundedYear: org.foundedYear || null,
      description: org.description || '', businessEmail: org.businessEmail || '', phone: org.phone || '',
      website: org.website || '', linkedIn: org.linkedIn || '', registrationNumber: org.registrationNumber || '',
      gstNumber: org.gstNumber || '', panNumber: org.panNumber || '', legalStructure: org.legalStructure || '',
    });
    this.dialog = 'profile';
  }

  saveProfile(): void {
    this.profileFormError = '';
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      const labels: Record<string, string> = {
        name: 'Organization name', displayName: 'Display name', legalName: 'Legal name',
        industry: 'Industry', foundedYear: 'Founded year', description: 'About company',
        businessEmail: 'Business email', phone: 'Phone', website: 'Website',
        linkedIn: 'LinkedIn', registrationNumber: 'Registration number',
        gstNumber: 'GST number', panNumber: 'PAN', legalStructure: 'Legal structure',
      };
      const invalid = Object.entries(this.profileForm.controls)
        .filter(([, control]) => control.invalid)
        .map(([name]) => labels[name] || name);
      this.profileFormError = `Please correct: ${invalid.join(', ')}.`;
      return;
    }
    const raw = this.profileForm.getRawValue();
    const general = this.compact({
      name: raw.name.trim(), displayName: raw.displayName.trim(), legalName: raw.legalName.trim(),
      industry: raw.industry.trim(), companySize: raw.companySize, foundedYear: raw.foundedYear,
      description: raw.description.trim(), businessEmail: raw.businessEmail.trim(), phone: raw.phone.trim(),
      website: raw.website.trim(), linkedIn: raw.linkedIn.trim(),
    });
    const legal = this.compact({
      registrationNumber: raw.registrationNumber.trim(), gstNumber: raw.gstNumber.trim().toUpperCase(),
      panNumber: raw.panNumber.trim().toUpperCase(), legalStructure: raw.legalStructure.trim(),
    });
    this.saving = true;
    const requests = [this.service.updateProfile(general)];
    if (Object.keys(legal).length) requests.push(this.service.updateLegal(legal));
    forkJoin(requests).pipe(
      finalize(() => { this.saving = false; this.cdr.markForCheck(); }),
    ).subscribe({
      next: () => { this.dialog = ''; this.loadOrganization(); void this.alerts.success('Company profile updated'); },
      error: (error) => void this.alerts.error('Update failed', this.alerts.messageFrom(error, 'Company details could not be updated.')),
    });
  }

  openLocation(location: CompanyLocation | null = null): void {
    this.editingLocation = location;
    this.locationForm.reset(location ? {
      name: location.name, code: location.code || '', addressLine1: location.addressLine1 || '',
      addressLine2: location.addressLine2 || '', city: location.city || '', state: location.state || '',
      postalCode: location.postalCode || '', country: location.country || '', phone: location.phone || '',
      email: location.email || '', timezone: location.timezone || 'Asia/Kolkata',
      isHeadOffice: !!location.isHeadOffice, status: location.status || 'active',
    } : {
      name: '', code: '', addressLine1: '', addressLine2: '', city: '', state: '',
      postalCode: '', country: 'India', phone: '', email: '', timezone: 'Asia/Kolkata',
      isHeadOffice: !(this.organization?.locations?.length), status: 'active',
    });
    this.dialog = 'location';
  }

  saveLocation(): void {
    if (this.locationForm.invalid) { this.locationForm.markAllAsTouched(); return; }
    const payload = this.compact(this.locationForm.getRawValue());
    const request = this.editingLocation
      ? this.service.updateLocation(this.editingLocation.id, payload)
      : this.service.createLocation(payload);
    this.saving = true;
    request.pipe(finalize(() => { this.saving = false; this.cdr.markForCheck(); })).subscribe({
      next: () => { this.dialog = ''; this.loadOrganization(); void this.alerts.success(`Location ${this.editingLocation ? 'updated' : 'created'}`); },
      error: (error) => void this.alerts.error('Location could not be saved', this.alerts.messageFrom(error, 'Please verify the location details.')),
    });
  }

  async deleteLocation(location: CompanyLocation): Promise<void> {
    if (!await this.alerts.confirm('Delete location?', `${location.name} will be removed from active company locations.`, 'Delete')) return;
    this.service.deleteLocation(location.id).subscribe({
      next: () => { this.loadOrganization(); void this.alerts.success('Location deleted'); },
      error: (error) => void this.alerts.error('Deletion failed', this.alerts.messageFrom(error, 'The location could not be deleted.')),
    });
  }

  openBranding(): void {
    this.brandingForm.reset({
      primaryColor: this.organization?.primaryColor || '#2457F5',
      darkColor: this.organization?.darkColor || '#14213D',
      lightColor: this.organization?.lightColor || '#F5F7FF',
    });
    this.dialog = 'branding';
  }
  saveBranding(): void {
    if (this.brandingForm.invalid) return;
    this.saving = true;
    this.service.updateBranding(this.brandingForm.getRawValue()).pipe(finalize(() => { this.saving = false; this.cdr.markForCheck(); })).subscribe({
      next: () => { this.dialog = ''; this.loadOrganization(); void this.alerts.success('Brand colors updated'); },
      error: (error) => void this.alerts.error('Branding update failed', this.alerts.messageFrom(error, 'Brand colors could not be updated.')),
    });
  }
  uploadLogo(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { void this.alerts.warning('Logo is too large', 'Select a file smaller than 5 MB.'); return; }
    this.saving = true;
    this.service.uploadLogo(file).pipe(finalize(() => { this.saving = false; this.cdr.markForCheck(); })).subscribe({
      next: () => { this.loadOrganization(); void this.alerts.success('Company logo updated'); },
      error: (error) => void this.alerts.error('Logo upload failed', this.alerts.messageFrom(error, 'The logo could not be uploaded.')),
    });
  }
  closeDialog(): void { if (!this.saving) this.dialog = ''; }

  private loadLocations(): void {
    this.service.locations().subscribe({
      next: (locations) => {
        if (this.organization) this.organization = { ...this.organization, locations };
        this.cdr.markForCheck();
      },
      error: () => undefined,
    });
  }
  private compact<T extends object>(value: T): Partial<T> {
    return Object.fromEntries(
      Object.entries(value).filter(([, item]) => item !== '' && item !== null && item !== undefined),
    ) as Partial<T>;
  }

  get displayName(): string {
    return this.organization?.displayName || this.organization?.name || 'Organization';
  }
  get legalName(): string {
    return this.organization?.legalName || this.organization?.name || 'Not provided';
  }
  get initials(): string {
    const words = this.displayName.trim().split(/\s+/).filter(Boolean);
    return (words.length > 1 ? `${words[0][0]}${words[1][0]}` : words[0]?.slice(0, 2) || 'OR').toUpperCase();
  }
  get primaryLocation(): CompanyLocation | null {
    const locations = this.organization?.locations || [];
    return locations.find((item) => item.isHeadOffice) || locations[0] || null;
  }
  get locationLabel(): string {
    const location = this.primaryLocation || this.organization?.headOffice;
    return [location?.city, location?.state, location?.country].filter(Boolean).join(', ') || 'Location not provided';
  }
  get addressLines(): string[] {
    const address = this.primaryLocation || this.organization?.headOffice;
    if (!address) return [];
    return [
      address.addressLine1,
      address.addressLine2,
      [address.city, address.postalCode].filter(Boolean).join(' '),
      [address.state, address.country].filter(Boolean).join(', '),
    ].filter((item): item is string => !!item);
  }
  get profileStrength(): number {
    if (!this.organization) return 0;
    const values = [
      this.organization.name, this.organization.industry, this.organization.description,
      this.organization.businessEmail, this.organization.phone, this.organization.website,
      this.organization.logoUrl, this.primaryLocation || this.organization.headOffice,
      this.organization.registrationNumber, this.organization.legalStructure,
    ];
    return Math.round(values.filter(Boolean).length / values.length * 100);
  }
  get profileStrengthLabel(): string {
    return this.profileStrength >= 80 ? 'Excellent' : this.profileStrength >= 50 ? 'Good' : 'Needs attention';
  }
  value(value: unknown): string { return value === undefined || value === null || value === '' ? 'Not provided' : String(value); }
  locationAddress(location: CompanyLocation): string {
    return [location.city, location.state, location.country].filter(Boolean).join(', ') || 'Address not provided';
  }
  formatDate(value: string | undefined): string {
    if (!value) return 'Not provided';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Not provided' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
  }

  private normalize(raw: any): CompanyProfileData {
    const subscription = raw.subscription || {};
    const address = raw.headOffice || raw.address || raw.registeredAddress || null;
    const locations: CompanyLocation[] = Array.isArray(raw.locations) ? raw.locations.map((item: any) => ({
      ...item,
      id: item.id || item._id || '',
      name: item.name || 'Office location',
    })) : [];
    return {
      ...raw,
      id: raw.id || raw._id || localStorage.getItem('org_id') || '',
      name: raw.name || localStorage.getItem('org_name') || 'Organization',
      orgCode: raw.orgCode || raw.code || localStorage.getItem('org_code') || '',
      plan: raw.plan || subscription.plan || localStorage.getItem('org_plan') || '',
      subscriptionStatus: raw.subscriptionStatus || subscription.status || localStorage.getItem('org_subscription_status') || '',
      subscriptionExpiresAt: raw.subscriptionExpiresAt || raw.expiresAt || subscription.expiresAt,
      businessEmail: raw.businessEmail || raw.email,
      phone: raw.phone || raw.phoneNumber,
      linkedIn: raw.linkedIn || raw.linkedin,
      registrationNumber: raw.registrationNumber || raw.companyRegistrationNumber,
      gstNumber: raw.gstNumber || raw.gstin,
      panNumber: raw.panNumber || raw.pan,
      foundedYear: raw.foundedYear || raw.foundedIn || null,
      description: raw.description || raw.about,
      headOffice: address,
      locations,
    };
  }

  private localOrganization(): CompanyProfileData {
    return {
      id: localStorage.getItem('org_id') || '',
      name: localStorage.getItem('org_name') || 'Organization',
      orgCode: localStorage.getItem('org_code') || '',
      plan: localStorage.getItem('org_plan') || '',
      subscriptionStatus: localStorage.getItem('org_subscription_status') || '',
      locations: [],
    };
  }
}
