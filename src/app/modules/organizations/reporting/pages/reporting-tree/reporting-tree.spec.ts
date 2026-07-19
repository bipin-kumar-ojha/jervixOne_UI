import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReportingTree } from './reporting-tree';

describe('ReportingTree', () => {
  let component: ReportingTree;
  let fixture: ComponentFixture<ReportingTree>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReportingTree]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReportingTree);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
