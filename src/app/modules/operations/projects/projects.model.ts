export type ProjectCurrency = 'INR' | 'USD';

export interface Project {
  _id?: string;
  projectName: string;
  description: string;
  startDate: string;
  deliveryDate: string;
  budget: number;
  currency?: ProjectCurrency;
  status: 'pending' | 'active' | 'completed' | 'on-hold' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'critical';
  techStacks: string[];
}
