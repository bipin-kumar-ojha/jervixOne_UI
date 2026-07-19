export interface FormOption {
  label: string;
  value: any;
}

export interface FormField {
  type: 'text' | 'email' | 'number' | 'textarea' | 'select' | 'file' | 'tel' | 'multiselect';
  name: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  options?: FormOption[];
  defaultValue?: any;
}