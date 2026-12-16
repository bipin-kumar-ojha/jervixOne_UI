import { TestBed } from '@angular/core/testing';
import { DesignationService } from './designations.service';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('DesignationService', () => {
  let service: DesignationService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [DesignationService, provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(DesignationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
