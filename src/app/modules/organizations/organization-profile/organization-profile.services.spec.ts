import { TestBed } from '@angular/core/testing';

import { OrganizationProfileServices } from './organization-profile.services';

describe('OrganizationProfileServices', () => {
  let service: OrganizationProfileServices;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(OrganizationProfileServices);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
