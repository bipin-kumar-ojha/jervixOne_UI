import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-home',
  imports: [RouterModule],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  orgName    = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

   ngOnInit(): void {
    const user = this.authService.getUser();
    this.orgName   = localStorage.getItem('org_name')  || '';
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
