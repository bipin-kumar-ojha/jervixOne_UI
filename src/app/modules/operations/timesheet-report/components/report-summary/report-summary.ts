import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-report-summary',
  standalone: true,
  templateUrl: './report-summary.html',
  styleUrl: './report-summary.scss',
})
export class ReportSummary {
  @Input() totalTasks = 0;
  @Input() completedTasks = 0;
  @Input() estimatedMinutes = 0;
  @Input() loggedMinutes = 0;

  formatMinutes(minutes: number): string {
    const safeMinutes = Math.max(Math.round(minutes || 0), 0);
    const hours = Math.floor(safeMinutes / 60);
    const remainder = safeMinutes % 60;
    return `${hours}h ${remainder}m`;
  }

  varianceMinutes(): number {
    return Math.abs(this.estimatedMinutes - this.loggedMinutes);
  }
}
