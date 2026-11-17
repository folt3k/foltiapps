import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { of } from 'rxjs';
import { HomeBudgetCategory } from '@api';
import { HomeBudgetService } from '../../home-budget.service';
import { UiHomeBudgetItem } from '../../home-budget.store';
import { HomeBudgetItemComponent } from './item.component';

describe('HomeBudgetItemComponent', () => {
  let component: HomeBudgetItemComponent;
  let fixture: ComponentFixture<HomeBudgetItemComponent>;
  let service: { moveItem: ReturnType<typeof vi.fn>; removeItem: ReturnType<typeof vi.fn> };
  const item: UiHomeBudgetItem = {
    id: 4,
    name: 'Kino',
    amount: 32.5,
    category: HomeBudgetCategory.CULTURE_DEVELOPMENT,
    spentOn: '2026-11-16',
  };

  beforeEach(async () => {
    service = { moveItem: vi.fn(() => of(item)), removeItem: vi.fn(() => of(undefined)) };
    await TestBed.configureTestingModule({
      imports: [HomeBudgetItemComponent],
      providers: [provideTaiga(), { provide: HomeBudgetService, useValue: service }],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeBudgetItemComponent);
    fixture.componentRef.setInput('item', item);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('wyświetla nazwę i kwotę', () => {
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Kino');
    expect(text).toContain('32.50 zł');
  });

  it('moveTargets zawiera pozostałe 3 kategorie', () => {
    expect(component.moveTargets().map((e) => e.category)).toEqual([
      HomeBudgetCategory.FIXED_COSTS,
      HomeBudgetCategory.ENTERTAINMENT,
      HomeBudgetCategory.UNEXPECTED,
    ]);
  });

  it('move i remove delegują do serwisu', () => {
    component.move(HomeBudgetCategory.UNEXPECTED);
    expect(service.moveItem).toHaveBeenCalledWith(item, HomeBudgetCategory.UNEXPECTED);
    component.remove();
    expect(service.removeItem).toHaveBeenCalledWith(4);
  });

  it('startEdit pokazuje formularz edycji', async () => {
    component.startEdit();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('fa-home-budget-edit-item')).not.toBeNull();
  });

  it('stopEdit chowa formularz edycji i przenosi fokus na przycisk menu', async () => {
    component.startEdit();
    await fixture.whenStable();
    component.stopEdit();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('fa-home-budget-edit-item')).toBeNull();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.textContent).toContain('Menu wydatku Kino');
    expect(document.activeElement).toBe(button);
  });

  it('anulowanie edycji w formularzu wywołuje stopEdit', async () => {
    component.startEdit();
    await fixture.whenStable();
    const stopEdit = vi.spyOn(component, 'stopEdit');
    const buttons: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('fa-home-budget-edit-item button'),
    );
    buttons.find((e) => e.textContent?.includes('Anuluj'))!.click();
    await fixture.whenStable();
    expect(stopEdit).toHaveBeenCalled();
    expect(component.editing()).toBe(false);
  });

  it('blokuje menu podczas ładowania', async () => {
    fixture.componentRef.setInput('item', { ...item, loading: true });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('button').disabled).toBe(true);
  });
});
