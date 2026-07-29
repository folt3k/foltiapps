import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExpenserListEditItemComponent } from './edit-item.component';

describe('EditItemComponent', () => {
  let component: ExpenserListEditItemComponent;
  let fixture: ComponentFixture<ExpenserListEditItemComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExpenserListEditItemComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ExpenserListEditItemComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
