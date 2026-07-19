import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DesignationCreate } from './designation-create';

describe('DesignationCreate', () => {
  let component: DesignationCreate;
  let fixture: ComponentFixture<DesignationCreate>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DesignationCreate]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DesignationCreate);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
