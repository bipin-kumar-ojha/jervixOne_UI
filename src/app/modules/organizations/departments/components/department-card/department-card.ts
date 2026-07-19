import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-department-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './department-card.html',
  styleUrl: './department-card.scss',
})
export class DepartmentCard {
  @Input() department: any;
  @Output() delete = new EventEmitter<void>();
  @Output() edit = new EventEmitter<void>();
}
