import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Activate } from './activate';
import { AuthService } from '../../../../core/services/auth.service';
import { ApiService } from '../../../../core/services/api.service';

describe('Activate', () => {
  let component: Activate;
  let fixture: ComponentFixture<Activate>;

  beforeEach(async () => {
    const authMock = {
      activateOrganization: vi.fn().mockReturnValue(of({ success: true })),
      isLoggedIn: vi.fn().mockReturnValue(false),
    };
    const apiMock = {
      post: vi.fn().mockReturnValue(of({ success: true })),
    };

    await TestBed.configureTestingModule({
      imports: [Activate],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authMock },
        { provide: ApiService, useValue: apiMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Activate);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
