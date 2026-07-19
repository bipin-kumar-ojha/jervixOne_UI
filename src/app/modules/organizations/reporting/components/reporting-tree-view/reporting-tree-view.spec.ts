import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReportingTreeView } from './reporting-tree-view';

describe('ReportingTreeView', () => {
  let component: ReportingTreeView;
  let fixture: ComponentFixture<ReportingTreeView>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReportingTreeView]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReportingTreeView);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
