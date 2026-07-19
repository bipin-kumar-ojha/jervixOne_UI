// (Removed stray/duplicate trackByValue definitions outside the class)
// (Removed duplicate misplaced methods)
// (Removed duplicate misplaced methods)
// (Removed stray/duplicate method definition outside the class)
import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormField } from '../../core/models/form-field.model';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-dynamic-form-modal',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './dynamic-form-modal.html',
  styleUrls: ['./dynamic-form-modal.scss']
})
export class DynamicFormModalComponent implements OnInit {
    dropdownOpen: { [key: string]: boolean } = {};

    toggleDropdown(fieldName: string) {
      this.dropdownOpen[fieldName] = !this.dropdownOpen[fieldName];
    }

    isDropdownOpen(fieldName: string): boolean {
      return !!this.dropdownOpen[fieldName];
    }

    onMultiSelectChange(fieldName: string, value: any, checked: boolean) {
      const arr = this.form.get(fieldName)?.value as any[];
      if (checked) {
        if (!arr.includes(value)) {
          this.form.get(fieldName)?.setValue([...arr, value]);
        }
      } else {
        this.form.get(fieldName)?.setValue(arr.filter(v => v !== value));
      }
    }
  @Input() title = '';
  @Input() fields: FormField[] = [];
  @Input() submitLabel = 'Save';

  @Output() save = new EventEmitter<any>();
  @Output() close = new EventEmitter<void>();

  selectedFiles: { [key: string]: File } = {};
  form!: FormGroup;
  previewUrls: { [key: string]: string } = {};

  constructor(private fb: FormBuilder) {}

  ngOnInit() {
    const group: any = {};
    this.fields.forEach(field => {
      const validators = [];
      if (field.required) {
        validators.push(Validators.required);
      }
      if (field.type === 'multiselect') {
        group[field.name] = [field.defaultValue || [], validators];
      } else {
        group[field.name] = [field.defaultValue || '', validators];
      }
    });
    this.form = this.fb.group(group);
  }

  trackByValue(index: number, value: any) {
    return value;
  }

  getOptionLabel(field: FormField, value: any): string {
    if (!field.options) return value;
    const found = field.options.find((opt: any) => opt.value === value);
    return found ? found.label : value;
  }

  removeMultiSelectItem(fieldName: string, value: any) {
    const arr = this.form.get(fieldName)?.value as any[];
    this.form.get(fieldName)?.setValue(arr.filter(v => v !== value));
  }

  onFileChange(event: any, fieldName: string) {
    const file = event.target.files[0];
    if (file) {
      this.setFile(fieldName, file);
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
  }

  onDrop(event: DragEvent, fieldName: string) {
    event.preventDefault();
    const file = event.dataTransfer?.files[0];
    if (file) {
      this.setFile(fieldName, file);
    }
  }

  setFile(fieldName: string, file: File) {
    this.selectedFiles[fieldName] = file;
    const reader = new FileReader();
    reader.onload = () => {
      this.previewUrls[fieldName] = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  submit() {
    if (this.form.invalid) return;
    const hasFile = Object.keys(this.selectedFiles).length > 0;
    if (hasFile) {
      const formData = new FormData();
      Object.keys(this.form.value).forEach(key => {
        formData.append(key, this.form.value[key]);
      });
      Object.keys(this.selectedFiles).forEach(key => {
        formData.append(key, this.selectedFiles[key]);
      });
      this.save.emit(formData);
    } else {
      this.save.emit(this.form.value);
    }
  }
}