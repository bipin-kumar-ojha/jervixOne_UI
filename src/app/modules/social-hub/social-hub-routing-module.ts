import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SocialHubShellComponent } from './pages/social-hub-shell';

const routes: Routes = [{
  path: '', component: SocialHubShellComponent, children: [
    { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    { path: 'dashboard', loadComponent: () => import('./pages/dashboard/social-hub-dashboard').then(m => m.SocialHubDashboardComponent) },
    { path: 'create', loadComponent: () => import('./pages/create-post/create-post').then(m => m.CreatePostComponent) },
    { path: 'posts', loadComponent: () => import('./pages/posts/posts').then(m => m.PostsComponent) },
    { path: 'calendar', loadComponent: () => import('./pages/content-calendar/content-calendar').then(m => m.ContentCalendarComponent) },
    { path: 'media-library', loadComponent: () => import('./pages/media-library/media-library').then(m => m.MediaLibraryComponent) },
    { path: 'approvals', loadComponent: () => import('./pages/approvals/approvals').then(m => m.ApprovalsComponent) },
    { path: 'accounts', loadComponent: () => import('./pages/connected-accounts/connected-accounts').then(m => m.ConnectedAccountsComponent) },
    { path: 'settings', loadComponent: () => import('./pages/settings/social-hub-settings').then(m => m.SocialHubSettingsComponent) },
  ],
}];

@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] })
export class SocialHubRoutingModule {}

