import { CommonModule, LowerCasePipe } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'app-projects',
  imports: [CommonModule, LowerCasePipe],
  templateUrl: './projects.html',
  styleUrl: './projects.scss',
})
export class Projects {
  projects = [
    {
      name: 'Security Enhancement Initiative',
      description: 'Comprehensive security audit and infrastructure upgrade',
      status: 'Active',
      progress: 65,
      team: 12,
      budget: '$450K',
      start: '15/01/2026',
      end: '30/06/2026',
    },
    {
      name: 'HR System Modernization',
      description: 'Upgrade HR management system and onboarding process',
      status: 'Active',
      progress: 40,
      team: 8,
      budget: '$280K',
      start: '01/02/2026',
      end: '31/05/2026',
    },
    {
      name: 'Mobile App Development',
      description: 'Native mobile applications for iOS and Android',
      status: 'Planning',
      progress: 15,
      team: 15,
      budget: '$620K',
      start: '01/03/2026',
      end: '31/12/2026',
    },
  ];
}
