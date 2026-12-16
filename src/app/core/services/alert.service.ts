import { Injectable } from '@angular/core';
import Swal, { SweetAlertIcon } from 'sweetalert2';

@Injectable({ providedIn: 'root' })
export class AlertService {
  success(title: string, text = ''): Promise<unknown> {
    return this.show(title, text, 'success');
  }

  error(title: string, text = ''): Promise<unknown> {
    return this.show(title, text, 'error');
  }

  warning(title: string, text = ''): Promise<unknown> {
    return this.show(title, text, 'warning');
  }

  async confirm(title: string, text: string, confirmButtonText = 'Confirm'): Promise<boolean> {
    const result = await Swal.fire({
      title,
      text,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText,
      cancelButtonText: 'Cancel',
      reverseButtons: true,
      focusCancel: true,
      customClass: this.classes(),
      buttonsStyling: false,
    });
    return result.isConfirmed;
  }

  async prompt(title: string, label: string, initialValue = '', input: 'text' | 'textarea' = 'textarea', required = true): Promise<string | null> {
    const result = await Swal.fire({
      title,
      input,
      inputLabel: label,
      inputValue: initialValue,
      inputPlaceholder: label,
      showCancelButton: true,
      confirmButtonText: 'Continue',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
      inputValidator: required ? (value) => value.trim() ? undefined : 'This field is required.' : undefined,
      customClass: this.classes(),
      buttonsStyling: false,
    });
    return result.isConfirmed ? String(result.value || '').trim() : null;
  }

  messageFrom(error: unknown, fallback: string): string {
    const value = error as { error?: { message?: string }; message?: string };
    return value?.error?.message || value?.message || fallback;
  }

  private show(title: string, text: string, icon: SweetAlertIcon): Promise<unknown> {
    return Swal.fire({
      title,
      text: text || undefined,
      icon,
      confirmButtonText: 'OK',
      customClass: this.classes(),
      buttonsStyling: false,
    });
  }

  private classes() {
    return {
      popup: 'jervix-alert',
      title: 'jervix-alert__title',
      htmlContainer: 'jervix-alert__text',
      confirmButton: 'jervix-alert__confirm',
      cancelButton: 'jervix-alert__cancel',
      input: 'jervix-alert__input',
    };
  }
}
