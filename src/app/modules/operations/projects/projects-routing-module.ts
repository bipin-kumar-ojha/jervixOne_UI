import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ProjectList } from './pages/project-list/project-list';
import { ProjectDetails } from './pages/project-details/project-details';

const routes: Routes = [
  {path: '', redirectTo: 'projects-list', pathMatch: 'full'},
  {
    path:'projects-list',
    component:ProjectList
  },
  {
    path: ':id',
    component: ProjectDetails
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ProjectsRoutingModule { }
