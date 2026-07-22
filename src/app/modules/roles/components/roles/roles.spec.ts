import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Roles } from './roles';

describe('Roles', () => {
  let component: Roles;
  let fixture: ComponentFixture<Roles>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Roles]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Roles);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should select and deselect all permissions', () => {
    component.permissionsList.set([
      { key: 'users.view', label: 'View users' },
      { key: 'users.create', label: 'Create users' }
    ]);

    component.toggleAllPermissions({ target: { checked: true } } as unknown as Event);
    expect(component.editablePermissions()).toEqual(['users.view', 'users.create']);

    component.toggleAllPermissions({ target: { checked: false } } as unknown as Event);
    expect(component.editablePermissions()).toEqual([]);
  });

  it('should only toggle permissions in the selected module', () => {
    const group = {
      name: 'Users',
      permissions: [
        { key: 'users.view', label: 'View users' },
        { key: 'users.create', label: 'Create users' }
      ]
    };
    component.editablePermissions.set(['roles.view']);

    component.toggleGroupPermissions(group, { target: { checked: true } } as unknown as Event);
    expect(component.editablePermissions()).toEqual(['roles.view', 'users.view', 'users.create']);

    component.toggleGroupPermissions(group, { target: { checked: false } } as unknown as Event);
    expect(component.editablePermissions()).toEqual(['roles.view']);
  });
});
