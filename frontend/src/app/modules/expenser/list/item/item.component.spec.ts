import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExpenserListItemComponent } from './item.component';

describe('ItemComponent', () => {
  let component: ExpenserListItemComponent;
  let fixture: ComponentFixture<ExpenserListItemComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExpenserListItemComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ExpenserListItemComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
