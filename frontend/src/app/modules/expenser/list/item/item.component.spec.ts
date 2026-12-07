import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTaiga } from '@taiga-ui/core';
import { UiExpenserItem } from '../../expenser.store';
import { ExpenserListItemComponent } from './item.component';

describe('ExpenserListItemComponent', () => {
  let component: ExpenserListItemComponent;
  let fixture: ComponentFixture<ExpenserListItemComponent>;
  const expense: UiExpenserItem = { id: 1, name: 'Coffee', value: 12.5, done: false };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExpenserListItemComponent],
      providers: [provideTaiga(), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ExpenserListItemComponent);
    fixture.componentRef.setInput('expense', expense);
    fixture.componentRef.setInput('index', 0);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('displays position, name and value', () => {
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('1.');
    expect(text).toContain('Coffee');
    expect(text).toContain('12.50 zł');
  });
});
