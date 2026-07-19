import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-designation-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './designation-card.html',
  styleUrl: './designation-card.scss',
})
export class DesignationCard {
  @Input() designation: any;
  @Output() delete = new EventEmitter<void>();
  @Output() edit = new EventEmitter<void>();

  getLevelColor(level: string): string {
    const colors: { [key: string]: string } = {
      'Entry': 'entry',
      'Mid': 'mid',
      'Senior': 'senior',
      'Lead': 'lead'
    };
    return colors[level] || 'mid';
  }

  formatSalary(min: number, max: number): string {
    if (!min || !max) return 'Competitive';
    return `₹${(min / 1000).toFixed(0)}K - ₹${(max / 1000).toFixed(0)}K`;
  }
}
