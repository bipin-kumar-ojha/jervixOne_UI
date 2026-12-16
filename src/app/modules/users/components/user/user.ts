import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../services/user.service';
import { AppUser, CreateUserDto } from '../../../../core/models/user.model';
import { RolesService } from '../../../roles/services/roles.service';
import { Role } from '../../../../core/models/roles.model';
import { PermissionService } from '../../../../core/services/permission.service';
import { FormField } from '../../../../core/models/form-field.model';
import { DynamicFormModalComponent } from '../../../../shared/dynamic-form-modal/dynamic-form-modal';
import { AlertService } from '../../../../core/services/alert.service';
import { SubscriptionService } from '../../../../core/services/subscription.service';

@Component({
  selector: 'app-user',
  standalone: true,
  imports: [CommonModule, FormsModule, DynamicFormModalComponent],
  templateUrl: './user.html',
  styleUrls: ['./user.scss', './user-directory.scss']
})
export class User implements OnInit {

  private userService = inject(UserService);
  private roleService = inject(RolesService);
  private alerts = inject(AlertService);
  subscriptionService = inject(SubscriptionService);
  permission = inject(PermissionService);
  users = signal<AppUser[]>([]);
  loading = signal<boolean>(false);
  showAddUser = signal<boolean>(false);
  roles = signal<Role[]>([]);
  searchQuery = signal('');
  roleFilter = signal('all');
  statusFilter = signal('all');
  roleOptions = computed(() => Array.from(new Set(this.users().map((user) => user.role?.name).filter(Boolean))).sort());
  filteredUsers = computed(() => { const query = this.searchQuery().trim().toLowerCase(); return this.users().filter((user) => { const matchesSearch = !query || `${user.name} ${user.email} ${user.role?.name || ''}`.toLowerCase().includes(query); const matchesRole = this.roleFilter() === 'all' || user.role?.name === this.roleFilter(); const matchesStatus = this.statusFilter() === 'all' || (this.statusFilter() === 'active' ? user.isActive : !user.isActive); return matchesSearch && matchesRole && matchesStatus; }); });
  activeUserCount = computed(() => this.users().filter((user) => user.isActive).length);
  inactiveUserCount = computed(() => this.users().length - this.activeUserCount());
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
    this.subscriptionService.load().subscribe({ error: () => undefined });
  }
  initials(name: string): string { return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase(); }
  updateSearch(event: Event): void { this.searchQuery.set((event.target as HTMLInputElement).value); }
  updateRole(event: Event): void { this.roleFilter.set((event.target as HTMLSelectElement).value); }
  updateStatus(event: Event): void { this.statusFilter.set((event.target as HTMLSelectElement).value); }
  clearFilters(): void { this.searchQuery.set(''); this.roleFilter.set('all'); this.statusFilter.set('all'); }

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
    if (this.subscriptionService.isLimitReached('users')) {
      const limit = this.subscriptionService.subscription()?.usage.users.limit;
      void this.alerts.warning('User limit reached', `Your current subscription allows up to ${limit} users. Upgrade your subscription to add more users.`);
      return;
    }
    this.getRoles();
    this.showAddUser.set(true);
  }

  closeAddUserModal() {
    this.showAddUser.set(false);
  }

  onAddUserSubmit(data: any) {

    const { name, email, password, confirmPassword, role } = data;

    if (!name || !email || !password || !confirmPassword) {
      void this.alerts.warning('Missing information', 'Please complete all required fields.');
      return;
    }

    if (password !== confirmPassword) {
      void this.alerts.warning('Passwords do not match', 'Enter the same password in both password fields.');
      return;
    }

    this.userService.createUser({ name, email, password, role }).subscribe({
      next: () => {
        this.closeAddUserModal();
        this.getAllUsers();
        this.subscriptionService.refresh().subscribe({ error: () => undefined });
        void this.alerts.success('User created', 'The user account was created successfully.');
      },
      error: (error) => { const message = error?.error?.code === 'USER_LIMIT_REACHED' ? `Your current subscription allows up to ${this.subscriptionService.subscription()?.usage.users.limit} users. Upgrade your subscription to add more users.` : this.alerts.messageFrom(error, 'Failed to create user.'); void this.alerts.error('Creation failed', message); }
    });

  }

}
