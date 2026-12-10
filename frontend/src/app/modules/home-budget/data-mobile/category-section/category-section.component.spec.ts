import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideTaiga } from '@taiga-ui/core';
import { HomeBudgetCategory, HomeBudgetItem } from '@api';
import { HOME_BUDGET_CATEGORY_META } from '../../home-budget.models';
import { HomeBudgetService } from '../../home-budget.service';
import { HomeBudgetColumn, HomeBudgetStore } from '../../home-budget.store';
import { HomeBudgetAddItemComponent } from '../../data-desktop/add-item/add-item.component';
import { HomeBudgetItemComponent } from '../../data-desktop/item/item.component';
import { HomeBudgetCategorySectionComponent } from './category-section.component';

function item(
  id: number,
  amount: number,
  category: HomeBudgetCategory,
  name = `Expense ${id}`,
): HomeBudgetItem {
  return { id, name, amount, category, spentOn: new Date('2026-11-16'), periodId: 1 };
}

describe('HomeBudgetCategorySectionComponent', () => {
  let fixture: ComponentFixture<HomeBudgetCategorySectionComponent>;
  let component: HomeBudgetCategorySectionComponent;
  let store: HomeBudgetStore;
  let el: HTMLElement;

  function column(category = HomeBudgetCategory.ENTERTAINMENT): HomeBudgetColumn {
    return store.columns().find((e) => e.category === category)!;
  }

  function button(): HTMLButtonElement {
    return el.querySelector('button[tuiAccordion]')!;
  }

  function panel(): HTMLElement {
    return el.querySelector('tui-expand')!;
  }

  async function render(category = HomeBudgetCategory.ENTERTAINMENT): Promise<void> {
    fixture.componentRef.setInput('column', column(category));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function expand(): Promise<void> {
    button().click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeBudgetCategorySectionComponent],
      providers: [provideTaiga(), { provide: HomeBudgetService, useValue: {} }],
    }).compileComponents();

    store = TestBed.inject(HomeBudgetStore);
    store.setPeriods([{ id: 1, startDate: '2026-10-13', endDate: '2026-11-14' }]);
    store.selectPeriod(1);
    fixture = TestBed.createComponent(HomeBudgetCategorySectionComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
  });

  it('renders the collapsed header inside a card with icon, label and total', async () => {
    store.setItems([
      item(1, 12.5, HomeBudgetCategory.ENTERTAINMENT),
      item(2, 7.25, HomeBudgetCategory.ENTERTAINMENT),
      item(3, 100, HomeBudgetCategory.FIXED_COSTS),
    ]);
    await render();

    const meta = HOME_BUDGET_CATEGORY_META[HomeBudgetCategory.ENTERTAINMENT];
    expect(el.classList).toContain('block');
    expect(el.querySelector('.card tui-accordion')).not.toBeNull();
    expect(el.querySelector('h3')).toBeNull();
    expect(button().closest('tui-accordion')).not.toBeNull();
    expect(button().textContent).toContain(meta.label);
    expect(button().textContent).toContain('Suma:');
    expect(button().textContent).toContain('19.75 zł');
    expect(button().querySelector('tui-icon')?.classList).toContain(meta.iconClass);
    expect(button().getAttribute('aria-expanded')).toBe('false');
    expect(button().classList).not.toContain('_chevron-rotated');
    expect(panel().classList).not.toContain('_expanded');
    expect(el.querySelectorAll('fa-home-budget-item').length).toBe(0);
    expect(el.querySelector('fa-home-budget-add-item')).toBeNull();
  });

  it('links the button and the expandable region', async () => {
    await render();

    expect(component.buttonId()).toBe(`home-budget-section-${HomeBudgetCategory.ENTERTAINMENT}-button`);
    expect(button().id).toBe(component.buttonId());
    const controls = button().getAttribute('aria-controls');
    expect(controls).toBeTruthy();
    expect(panel().id).toBe(controls);
    expect(panel().getAttribute('role')).toBe('region');
    expect(panel().getAttribute('aria-labelledby')).toBe(component.buttonId());
  });

  it('describes the button with a screen reader only description outside the accordion', async () => {
    await render();

    const description = el.querySelector<HTMLElement>(`#${component.descId()}`);
    expect(component.descId()).toBe(`home-budget-section-${HomeBudgetCategory.ENTERTAINMENT}-desc`);
    expect(button().getAttribute('aria-describedby')).toBe(component.descId());
    expect(description).not.toBeNull();
    expect(description?.classList).toContain('sr-only');
    expect(description?.textContent).toContain(
      HOME_BUDGET_CATEGORY_META[HomeBudgetCategory.ENTERTAINMENT].description,
    );
    expect(description?.closest('tui-accordion')).toBeNull();
  });

  it('uses different ids for different categories', async () => {
    await render(HomeBudgetCategory.FIXED_COSTS);
    const fixedButtonId = component.buttonId();
    const fixedDescId = component.descId();
    await render(HomeBudgetCategory.UNEXPECTED);
    expect(component.buttonId()).not.toBe(fixedButtonId);
    expect(component.descId()).not.toBe(fixedDescId);
  });

  it('expands and collapses on button click', async () => {
    store.setItems([
      item(1, 12.5, HomeBudgetCategory.ENTERTAINMENT),
      item(2, 7.25, HomeBudgetCategory.ENTERTAINMENT),
      item(3, 100, HomeBudgetCategory.FIXED_COSTS),
    ]);
    await render();

    await expand();

    expect(button().getAttribute('aria-expanded')).toBe('true');
    expect(button().classList).toContain('_chevron-rotated');
    expect(panel().classList).toContain('_expanded');
    expect(el.querySelectorAll('fa-home-budget-item').length).toBe(2);
    expect(panel().textContent).toContain('Expense 1');
    expect(panel().textContent).not.toContain('Expense 3');
    expect(panel().textContent).not.toContain(
      HOME_BUDGET_CATEGORY_META[HomeBudgetCategory.ENTERTAINMENT].description,
    );

    await expand();

    expect(button().getAttribute('aria-expanded')).toBe('false');
    expect(button().classList).not.toContain('_chevron-rotated');
    expect(panel().classList).not.toContain('_expanded');
  });

  it('shows the empty period message when the category has no expenses', async () => {
    await render();
    await expand();

    expect(panel().textContent).toContain('Brak wydatków w tym okresie.');
    expect(panel().textContent).not.toContain('Brak wydatków pasujących do wyszukiwania.');
  });

  it('shows the no search results message when filtered', async () => {
    store.setItems([item(1, 12.5, HomeBudgetCategory.ENTERTAINMENT, 'Cinema')]);
    store.setFilter('rent');
    await render();
    await expand();

    expect(el.querySelectorAll('fa-home-budget-item').length).toBe(0);
    expect(panel().textContent).toContain('Brak wydatków pasujących do wyszukiwania.');
    expect(panel().textContent).not.toContain('Brak wydatków w tym okresie.');
  });

  it('shows the add item button without hover reveal when a period is selected', async () => {
    await render();
    await expand();

    const addItem = fixture.debugElement.query(By.directive(HomeBudgetAddItemComponent));
    expect(addItem).not.toBeNull();
    const addItemComponent = addItem.componentInstance as HomeBudgetAddItemComponent;
    expect(addItemComponent.category()).toBe(HomeBudgetCategory.ENTERTAINMENT);
    expect(addItemComponent.revealOnHover()).toBe(false);
    expect(addItem.nativeElement.querySelector('button').classList).not.toContain('opacity-0');
  });

  it('hides the add item button without a selected period', async () => {
    store.selectPeriod(null);
    await render();
    await expand();

    expect(el.querySelector('fa-home-budget-add-item')).toBeNull();
  });

  it('moves focus to the toggle button when an item is detached', async () => {
    store.setItems([item(1, 12.5, HomeBudgetCategory.ENTERTAINMENT)]);
    await render();
    await expand();

    const itemDebug = fixture.debugElement.query(By.directive(HomeBudgetItemComponent));
    (itemDebug.componentInstance as HomeBudgetItemComponent).detached.emit();

    expect(document.activeElement).toBe(button());
  });

  it('focusToggle does not throw before the view is rendered', () => {
    expect(() => component.focusToggle()).not.toThrow();
  });
});
