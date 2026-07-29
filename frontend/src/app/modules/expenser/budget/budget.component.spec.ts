import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExpenserBudgetComponent } from './budget.component';

describe('BudgetComponent', () => {
  let component: ExpenserBudgetComponent;
  let fixture: ComponentFixture<ExpenserBudgetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExpenserBudgetComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ExpenserBudgetComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
