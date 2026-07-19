import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OrganizationShell } from './organization-shell';

describe('OrganizationShell', () => {
  let component: OrganizationShell;
  let fixture: ComponentFixture<OrganizationShell>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrganizationShell]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OrganizationShell);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
