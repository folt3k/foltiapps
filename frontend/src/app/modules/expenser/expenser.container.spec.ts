import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTaiga } from '@taiga-ui/core';
import { ExpenserContainer } from './expenser.container';

describe('ExpenserContainer', () => {
  let component: ExpenserContainer;
  let fixture: ComponentFixture<ExpenserContainer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExpenserContainer],
      providers: [provideTaiga(), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ExpenserContainer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
