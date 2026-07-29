import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExpenserComponent } from './expenser.component';

describe('ExpenserComponent', () => {
  let component: ExpenserComponent;
  let fixture: ComponentFixture<ExpenserComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExpenserComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ExpenserComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
