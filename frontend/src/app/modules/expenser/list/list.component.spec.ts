import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExpenserListComponent } from './list.component';

describe('ListComponent', () => {
  let component: ExpenserListComponent;
  let fixture: ComponentFixture<ExpenserListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExpenserListComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ExpenserListComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
