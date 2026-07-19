import { Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'auth/login', pathMatch: 'full' },
  {
    path: 'auth',
    loadChildren: () => import('./modules/auth/auth-module').then(m => m.AuthModule)
  },
  // Removed root-level register route. Now handled under /auth/register
  {
    path:'app',
    loadChildren: () => import('./layout/main/main-layout-module').then(m => m.MainLayoutModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'welcome',
    loadChildren: () => import('./modules/welcome/welcome-module').then(m => m.WelcomeModule),
    canActivate: [AuthGuard]
  },
  
  { path: '**', redirectTo: 'auth/login' }
];
