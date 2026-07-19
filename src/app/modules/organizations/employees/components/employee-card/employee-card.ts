import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-employee-card',
  standalone: true,
  imports: [RouterModule, CommonModule],
  templateUrl: './employee-card.html',
  styleUrl: './employee-card.scss',
})
export class EmployeeCard {
  @Input() employee: any;
  @Input() departmentName: string = '';
  @Input() designationName: string = '';
  @Output() delete = new EventEmitter<void>();
}
