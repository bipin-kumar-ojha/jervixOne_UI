import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../services/user.service';
import { AppUser, CreateUserDto } from '../../../../core/models/user.model';
import { RolesService } from '../../../roles/services/roles.service';
import { Role } from '../../../../core/models/roles.model';
import { PermissionService } from '../../../../core/services/permission.service';
import { FormField } from '../../../../core/models/form-field.model';
import { DynamicFormModalComponent } from '../../../../shared/dynamic-form-modal/dynamic-form-modal';

@Component({
  selector: 'app-user',
  standalone: true,
  imports: [CommonModule, FormsModule, DynamicFormModalComponent],
  templateUrl: './user.html',
  styleUrl: './user.scss'
})
export class User implements OnInit {

  private userService = inject(UserService);
  private roleService = inject(RolesService);
  permission = inject(PermissionService);
  users = signal<AppUser[]>([]);
  loading = signal<boolean>(false);
  showAddUser = signal<boolean>(false);
  roles = signal<Role[]>([]);
  addUserFields: FormField[] = [
    {
      type: 'text',
      name: 'name',
      label: 'Name',
      placeholder: 'Enter Name',
      required: true
    },
    {
      type: 'email',
      name: 'email',
      label: 'Email',
      placeholder: 'Enter Email',
      required: true
    },
    {
      type: 'text',
      name: 'password',
      label: 'Password',
      placeholder: 'Enter Password',
      required: true
    },
    {
      type: 'text',
      name: 'confirmPassword',
      label: 'Confirm Password',
      placeholder: 'Confirm Password',
      required: true
    },
    {
      type: 'select',
      name: 'role',
      label: 'Role',
      options: []
    }
  ];

  ngOnInit() {
    this.getAllUsers();
  }

  getRoles() {
    this.roleService.getRoles().subscribe({
      next: (res) => {

        const roles = res.data ?? [];
        this.roles.set(roles);

        const roleField = this.addUserFields.find(f => f.name === 'role');

        if (roleField) {
          roleField.options = roles.map(r => ({
            label: r.name,
            value: r._id
          }));
        }

      },
      error: () =>{
        this.roles.set([]);
        console.error('Failed to fetch roles');
      }
    });
  }

  getAllUsers() {
    this.loading.set(true);

    this.userService.getUsers().subscribe({
      next: (res) => {
        this.users.set(res.data ?? []);
        console.log('Fetched users:', res.data);
        this.loading.set(false);
      },
      error: () => {
        this.users.set([]);
        this.loading.set(false);
        console.error('Failed to fetch users');
      }
    });
  }

  openAddUserModal() {
    this.getRoles();
    this.showAddUser.set(true);
  }

  closeAddUserModal() {
    this.showAddUser.set(false);
  }

  onAddUserSubmit(data: any) {

    const { name, email, password, confirmPassword, role } = data;

    if (!name || !email || !password || !confirmPassword) {
      console.error('All fields required');
      return;
    }

    if (password !== confirmPassword) {
      console.error('Passwords do not match');
      return;
    }

    this.userService.createUser({ name, email, password, role }).subscribe({
      next: () => {
        this.closeAddUserModal();
        this.getAllUsers();
      },
      error: () => console.error('Failed to create user')
    });

  }

}