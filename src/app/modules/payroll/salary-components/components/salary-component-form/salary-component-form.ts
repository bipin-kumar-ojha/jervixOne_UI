import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnChanges, OnInit, SimpleChanges, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SalaryComponent, SalaryComponentOption, SalaryComponentPayload, humanizeSalaryValue, mapSalaryComponentFormToPayload } from '../../models/salary-component.model';

@Component({ selector: 'app-salary-component-form', standalone: true, imports: [CommonModule, ReactiveFormsModule], templateUrl: './salary-component-form.html', styleUrl: './salary-component-form.scss' })
export class SalaryComponentForm implements OnInit, OnChanges {
  readonly component = input<SalaryComponent | null>(null);
  readonly options = input<SalaryComponentOption[]>([]);
  readonly readonly = input(false);
  readonly validityChanged = output<boolean>();
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private generatedCode = true;
  readonly humanize = humanizeSalaryValue;
  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    code: ['', [Validators.required, Validators.maxLength(30), Validators.pattern(/^[A-Z][A-Z0-9_]*$/)]],
    description: ['', Validators.maxLength(500)], category: ['earning', Validators.required],
    calculationType: ['fixed', Validators.required], defaultValue: [0, Validators.min(0)], percentage: [0],
    percentageBase: ['none'], customBaseComponentCodes: [[] as string[]], isTaxable: false,
    isStatutory: false, statutoryType: ['none'], affectsGross: true, affectsNetPay: true,
    affectsCTC: true, isProratable: true, isAttendanceLinked: false, attendanceLinkType: ['none'],
    isRecurring: true, isVisibleOnPayslip: true, displayOrder: [0, [Validators.min(0), Validators.pattern(/^\d+$/)]], status: ['active'],
  });

  ngOnInit(): void {
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.validityChanged.emit(this.form.valid));
    this.form.controls.name.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((name) => {
      if (!this.component() && this.generatedCode) this.form.controls.code.setValue(this.toCode(name), { emitEvent: false });
    });
    this.form.controls.category.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => this.applyCategoryDefaults(value));
    this.form.controls.calculationType.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.applyDynamicRules());
    this.form.controls.percentageBase.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.applyDynamicRules());
    this.form.controls.isStatutory.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.applyDynamicRules());
    this.form.controls.isAttendanceLinked.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.applyDynamicRules());
    this.populate();
  }
  ngOnChanges(changes: SimpleChanges): void { if (changes['component'] && !changes['component'].firstChange) this.populate(); if (changes['readonly'] && !changes['readonly'].firstChange) this.setAccess(); }
  codeInput(event: Event): void { this.generatedCode = false; this.form.controls.code.setValue(this.toCode((event.target as HTMLInputElement).value)); }
  error(control: keyof typeof this.form.controls): string {
    const field = this.form.controls[control]; if (!field.touched || !field.errors) return '';
    if (field.errors['required']) return 'This field is required.';
    if (field.errors['minlength']) return 'Enter at least 2 characters.';
    if (field.errors['maxlength']) return `Maximum ${field.errors['maxlength'].requiredLength} characters.`;
    if (field.errors['pattern']) return control === 'code' ? 'Start with a letter; use uppercase letters, numbers and underscores.' : 'Enter a whole number.';
    if (field.errors['min']) return 'Value cannot be negative.';
    if (field.errors['max']) return 'Percentage cannot exceed 100.';
    return 'Check this value.';
  }
  categoryHelp(): string { return ({ earning: 'Adds value to employee earnings.', deduction: 'Reduces employee net salary.', employer_contribution: 'Adds to company cost but does not reduce employee net pay.' } as Record<string, string>)[this.form.controls.category.value]; }
  attendanceHelp(): string { return ({ loss_of_pay: 'Used later by the payroll engine for unpaid days.', overtime: 'Used later for attendance-based overtime earnings.' } as Record<string, string>)[this.form.controls.attendanceLinkType.value] || 'Only one active component can use a given attendance link type.'; }
  get isSystemRestricted(): boolean { return !!this.component()?.isSystemDefined; }
  get filteredOptions(): SalaryComponentOption[] { return this.options().filter((item) => item.code !== this.component()?.code); }
  getPayload(): SalaryComponentPayload | null {
    this.form.markAllAsTouched(); this.applyDynamicRules(); if (this.form.invalid) return null;
    return mapSalaryComponentFormToPayload(this.form.getRawValue());
  }
  systemPayload(payload: SalaryComponentPayload): Partial<SalaryComponentPayload> { return { name: payload.name, description: payload.description, isVisibleOnPayslip: payload.isVisibleOnPayslip, displayOrder: payload.displayOrder }; }
  markPristine(): void { this.form.markAsPristine(); }

  private populate(): void {
    const value = this.component();
    if (value) this.form.reset({ ...value, customBaseComponentCodes: value.customBaseComponentCodes || [] });
    else this.form.reset({ name: '', code: '', description: '', category: 'earning', calculationType: 'fixed', defaultValue: 0, percentage: 0, percentageBase: 'none', customBaseComponentCodes: [], isTaxable: false, isStatutory: false, statutoryType: 'none', affectsGross: true, affectsNetPay: true, affectsCTC: true, isProratable: true, isAttendanceLinked: false, attendanceLinkType: 'none', isRecurring: true, isVisibleOnPayslip: true, displayOrder: 0, status: 'active' });
    this.generatedCode = !value; this.applyDynamicRules(); this.setAccess(); this.form.markAsPristine();
  }
  private setAccess(): void {
    this.form.enable({ emitEvent: false });
    if (this.readonly()) this.form.disable({ emitEvent: false });
    else if (this.isSystemRestricted) Object.entries(this.form.controls).forEach(([key, control]) => { if (!['name', 'description', 'isVisibleOnPayslip', 'displayOrder'].includes(key)) control.disable({ emitEvent: false }); });
  }
  private applyCategoryDefaults(category: string): void {
    if (this.readonly()) return;
    const defaults = category === 'earning' ? { affectsGross: true, affectsNetPay: true, affectsCTC: true } : category === 'deduction' ? { affectsGross: false, affectsNetPay: true, affectsCTC: false } : { affectsGross: false, affectsNetPay: false, affectsCTC: true };
    this.form.patchValue(defaults, { emitEvent: false });
    if (category === 'employer_contribution') this.form.controls.affectsNetPay.disable({ emitEvent: false }); else if (!this.isSystemRestricted) this.form.controls.affectsNetPay.enable({ emitEvent: false });
  }
  private applyDynamicRules(): void {
    const percentage = this.form.controls.calculationType.value === 'percentage';
    this.form.controls.percentage.setValidators(percentage ? [Validators.required, Validators.min(0.01), Validators.max(100)] : []);
    this.form.controls.percentageBase.setValidators(percentage ? [Validators.required, Validators.pattern(/^(?!none$).+/)] : []);
    this.form.controls.customBaseComponentCodes.setValidators(percentage && this.form.controls.percentageBase.value === 'custom' ? [Validators.required, Validators.minLength(1)] : []);
    this.form.controls.statutoryType.setValidators(this.form.controls.isStatutory.value ? [Validators.required, Validators.pattern(/^(?!none$).+/)] : []);
    this.form.controls.attendanceLinkType.setValidators(this.form.controls.isAttendanceLinked.value ? [Validators.required, Validators.pattern(/^(?!none$).+/)] : []);
    [this.form.controls.percentage, this.form.controls.percentageBase, this.form.controls.customBaseComponentCodes, this.form.controls.statutoryType, this.form.controls.attendanceLinkType].forEach((control) => control.updateValueAndValidity({ emitEvent: false }));
    this.validityChanged.emit(this.form.valid);
  }
  private toCode(value: string): string { return value.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30); }
}
