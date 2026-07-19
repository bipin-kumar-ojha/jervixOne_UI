import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OperationsShell } from './operations-shell';

describe('OperationsShell', () => {
  let component: OperationsShell;
  let fixture: ComponentFixture<OperationsShell>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OperationsShell]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OperationsShell);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
