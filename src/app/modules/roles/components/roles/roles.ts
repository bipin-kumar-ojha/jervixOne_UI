import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RolesService } from '../../services/roles.service';
import { CreateRoleDto, Role } from '../../../../core/models/roles.model';
import { PermissionService } from '../../../../core/services/permission.service';
import { FormField } from '../../../../core/models/form-field.model';
import { DynamicFormModalComponent } from '../../../../shared/dynamic-form-modal/dynamic-form-modal';

@Component({
  selector: 'app-roles',
  imports: [CommonModule, FormsModule, DynamicFormModalComponent],
  templateUrl: './roles.html',
  styleUrl: './roles.scss',
})
export class Roles {

  private roleService = inject(RolesService);
  private permissionService = inject(PermissionService);
  roles = signal<Role[]>([]);
  selectedRole = signal<Role | null>(null);
  loading = signal<boolean>(false);
  selectedRoleLoading = signal<boolean>(false);
  showAddRole = signal<boolean>(false);
  permissionsList = signal<{ key: string; label: string }[]>([]);
  editablePermissions = signal<string[]>([]);
  permissionGroups = computed(() => {
    const groups = new Map<string, { name: string; permissions: { key: string; label: string }[] }>();

    this.permissionsList().forEach((permission) => {
      const groupKey = permission.key.split('.')[0] || 'general';
      const groupName = this.formatLabel(groupKey);
      const group = groups.get(groupKey) ?? { name: groupName, permissions: [] };

      group.permissions.push(permission);
      groups.set(groupKey, group);
    });

    return Array.from(groups.values());
  });

  newRole: CreateRoleDto = {
    name: '',
    description: '',
    permissions: []
  }

  roleFields: FormField[] = [
  {
    name: 'name',
    label: 'Role Name',
    type: 'text',
    placeholder: 'Enter role name'
  },
  {
    name: 'description',
    label: 'Description',
    type: 'textarea',
    placeholder: 'Enter role description'
  }
];

  formatLabel(key: string): string {
  return key
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, char => char.toUpperCase());
}

  getPermissionCount(role: Role): number {
    return role.permissions?.length ?? 0;
  }

  getSelectedPermissionCount(): number {
    return this.editablePermissions().length;
  }

  getSelectedPermissionCountForGroup(group: { permissions: { key: string; label: string }[] }): number {
    return group.permissions.filter((permission) =>
      this.editablePermissions().includes(permission.key)
    ).length;
  }

  isPermissionSelected(permission: string): boolean {
    return this.editablePermissions().includes(permission);
  }

  areAllPermissionsSelected(): boolean {
    const permissions = this.permissionsList();
    return permissions.length > 0 && permissions.every(({ key }) => this.isPermissionSelected(key));
  }

  areSomePermissionsSelected(): boolean {
    const selectedCount = this.permissionsList().filter(({ key }) =>
      this.isPermissionSelected(key)
    ).length;

    return selectedCount > 0 && selectedCount < this.permissionsList().length;
  }

  areAllGroupPermissionsSelected(group: { permissions: { key: string; label: string }[] }): boolean {
    return group.permissions.length > 0 && group.permissions.every(({ key }) =>
      this.isPermissionSelected(key)
    );
  }

  areSomeGroupPermissionsSelected(group: { permissions: { key: string; label: string }[] }): boolean {
    const selectedCount = this.getSelectedPermissionCountForGroup(group);
    return selectedCount > 0 && selectedCount < group.permissions.length;
  }

  ngOnInit() {
    if (!this.permissionService.has('roles.view')) {
    return;  // stop here
    }

    this.getRoles();
    this.getPermissions();
  }

  getPermissions() {
  this.permissionService.getPermissions().subscribe({
    next: (res) => {

      const permissionsObject = res.data || {};

      const permissionsArray = Object.entries(permissionsObject).map(
        ([key, value]) => ({
          key: value as string,          // "users.view"
          label: this.formatLabel(key)   // "Users View"
        })
      );

      this.permissionsList.set(permissionsArray);
    },
    error: () => {
      console.error('Failed to fetch permissions');
      this.permissionsList.set([]);
    }
  });
}

  getRoles() {
    this.loading.set(true);

    this.roleService.getRoles().subscribe({
      next: (res) => {
        const data = res.data ?? [];
        this.roles.set(data);

        if (data.length > 0) {
          const firstRole = data[0];

          this.setSelectedRole(firstRole);
        }

        this.loading.set(false);
      },
      error: () => {
        this.roles.set([]);
        this.loading.set(false);
      }
    });
  }

  selectRole(role: Role) {
    if (!role._id) {
      alert('Unable to load this role because its ID is missing.');
      return;
    }

    this.setSelectedRole(role);
    this.selectedRoleLoading.set(true);
    const selectedRoleId = role._id;

    this.roleService.getRoleById(role._id).subscribe({
      next: (res) => {
        if (this.selectedRole()?._id !== selectedRoleId) return;

        const fullRole = res.data ?? role;
        this.setSelectedRole(fullRole);
        this.roles.set(
          this.roles().map((item) =>
            item._id === fullRole._id ? fullRole : item
          )
        );
        this.selectedRoleLoading.set(false);
      },
      error: () => {
        if (this.selectedRole()?._id !== selectedRoleId) return;

        this.selectedRoleLoading.set(false);
      }
    });
  }

  private setSelectedRole(role: Role) {
    this.selectedRole.set(role);
    this.editablePermissions.set([...(role.permissions ?? [])]);
  }

  openAddRoleModal() {
    this.showAddRole.set(true);
    this.newRole = {
      name: '',
      description: '',
      permissions: []
    };
  }

  closeAddRoleModal() {
    this.showAddRole.set(false);
  }

  handleRoleSubmit(data: any) {

  const payload: CreateRoleDto = {
    name: data.name,
    description: data.description,
    permissions: []
  };

  this.roleService.createRole(payload).subscribe({
    next: () => {
      this.closeAddRoleModal();
      this.getRoles();
    },
    error: () => {
      alert('Failed to create role');
    }
  });

}

  togglePermission(permission: string, event: Event) {
  const checked = (event.target as HTMLInputElement).checked;

  if (checked) {
    if (!this.editablePermissions().includes(permission)) {
      this.editablePermissions.set([...this.editablePermissions(), permission]);
    }
  } else {
    this.editablePermissions.set(this.editablePermissions().filter(
      p => p !== permission
    ));
  }
}

  toggleAllPermissions(event: Event) {
    const checked = (event.target as HTMLInputElement).checked;
    this.editablePermissions.set(
      checked ? this.permissionsList().map(({ key }) => key) : []
    );
  }

  toggleGroupPermissions(
    group: { permissions: { key: string; label: string }[] },
    event: Event
  ) {
    const checked = (event.target as HTMLInputElement).checked;
    const groupKeys = new Set(group.permissions.map(({ key }) => key));
    const permissionsOutsideGroup = this.editablePermissions().filter(
      (permission) => !groupKeys.has(permission)
    );

    this.editablePermissions.set(
      checked
        ? [...permissionsOutsideGroup, ...group.permissions.map(({ key }) => key)]
        : permissionsOutsideGroup
    );
  }

savePermissions() {
  const role = this.selectedRole();
  if (!role) return;
  if (!role._id) {
    alert('Unable to update permissions because the role ID is missing.');
    return;
  }

  this.roleService.updateRole(role._id, {
    permissions: this.editablePermissions()
  }).subscribe({
    next: () => {
      alert('Permissions updated successfully');
      this.getRoles(); // refresh data
    },
    error: () => {
      alert('Failed to update permissions');
    }
  });
}
}
