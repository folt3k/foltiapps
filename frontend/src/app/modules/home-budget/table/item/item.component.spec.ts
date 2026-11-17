import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga, TuiRoot } from '@taiga-ui/core';
import { of } from 'rxjs';
import { HomeBudgetCategory } from '@api';
import { HomeBudgetService } from '../../home-budget.service';
import { UiHomeBudgetItem } from '../../home-budget.store';
import { HomeBudgetItemComponent } from './item.component';

describe('HomeBudgetItemComponent', () => {
  let component: HomeBudgetItemComponent;
  let fixture: ComponentFixture<HomeBudgetItemComponent>;
  let service: { removeItem: ReturnType<typeof vi.fn> };
  const item: UiHomeBudgetItem = {
    id: 4,
    name: 'Kino',
    amount: 32.5,
    category: HomeBudgetCategory.CULTURE_DEVELOPMENT,
    spentOn: '2026-11-16',
    periodId: 1,
  };

  beforeEach(async () => {
    service = { removeItem: vi.fn(() => of(undefined)) };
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
    expect(text).toContain('32.5 zł');
  });

  it('remove deleguje do serwisu i emituje detached', () => {
    const detached = vi.fn();
    component.detached.subscribe(detached);
    component.remove();
    expect(service.removeItem).toHaveBeenCalledWith(4);
    expect(detached).toHaveBeenCalled();
  });

  it('ukrywa wrapper przycisku menu, gdy menu jest zamknięte', () => {
    const wrapper: HTMLElement = fixture.nativeElement.querySelector('button').parentElement;
    expect(wrapper.classList).toContain('opacity-0');
    expect(wrapper.classList).toContain('group-hover:opacity-100');
    expect(wrapper.classList).toContain('group-focus-within:opacity-100');
    expect(wrapper.classList).toContain('hover-none:opacity-100');
    expect(fixture.nativeElement.firstElementChild.classList).toContain('group');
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

@Component({
  imports: [TuiRoot, HomeBudgetItemComponent],
  template: '<tui-root><fa-home-budget-item [item]="item()" /></tui-root>',
})
class HostComponent {
  item = signal<UiHomeBudgetItem>({
    id: 7,
    name: 'Czynsz',
    amount: 1500,
    category: HomeBudgetCategory.FIXED_COSTS,
    spentOn: '2026-11-16',
    periodId: 1,
  });
}

describe('HomeBudgetItemComponent z otwartym menu', () => {
  let fixture: ComponentFixture<HostComponent>;
  let item: HomeBudgetItemComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideTaiga(), { provide: HomeBudgetService, useValue: { removeItem: vi.fn() } }],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    item = fixture.debugElement.query(
      (e) => e.componentInstance instanceof HomeBudgetItemComponent,
    ).componentInstance;
  });

  function menuWrapper(): HTMLElement {
    return fixture.nativeElement.querySelector('fa-home-budget-item button').parentElement;
  }

  it('pokazuje wrapper przycisku menu, gdy menu jest otwarte', async () => {
    expect(menuWrapper().classList).toContain('opacity-0');
    item.isEditMenuOpen.set(true);
    await fixture.whenStable();
    expect(menuWrapper().classList).not.toContain('opacity-0');
    item.isEditMenuOpen.set(false);
    await fixture.whenStable();
    expect(menuWrapper().classList).toContain('opacity-0');
  });

  it('menu zawiera tylko opcje Edytuj i Usuń bez przenoszenia', async () => {
    item.isEditMenuOpen.set(true);
    await fixture.whenStable();
    const options = Array.from(document.querySelectorAll('[tuiOption]')).map((e) => e.textContent?.trim());
    expect(options).toEqual(['Edytuj', 'Usuń']);
    expect(document.body.textContent).not.toContain('Przenieś do');
    expect('move' in item).toBe(false);
    expect('moveTargets' in item).toBe(false);
  });
});
