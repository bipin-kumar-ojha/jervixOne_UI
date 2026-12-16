import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { applyDefaultAvatar, getAvatarUrl } from '../../../../../core/utils/avatar.util';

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
  @Input() canUpdateStatus = false;
  @Output() statusChange = new EventEmitter<void>();

  avatarUrl(): string {
    return getAvatarUrl(this.employee);
  }

  useDefaultAvatar(event: Event): void {
    applyDefaultAvatar(event, this.employee?.gender);
  }

  isActive(): boolean { return String(this.employee?.status || 'active').toLowerCase() === 'active'; }
  salaryStatusLabel(): string {
    return ({ not_assigned: 'Not assigned', active: 'Active', on_hold: 'On hold' } as Record<string,string>)[this.employee?.salaryStatus] || 'Not assigned';
  }
}
