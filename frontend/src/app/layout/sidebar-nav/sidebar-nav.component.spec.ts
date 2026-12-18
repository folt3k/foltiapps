import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Component, signal } from '@angular/core';
import { provideTaiga, TuiRoot } from '@taiga-ui/core';
import { BehaviorSubject, map, Observable } from 'rxjs';
import { LayoutStore } from '../layout.store';
import { SidebarNavComponent } from './sidebar-nav.component';

@Component({ template: '' })
class EmptyComponent {}

@Component({
  imports: [TuiRoot, SidebarNavComponent],
  template: '<tui-root><fa-sidebar-nav [collapsed]="collapsed()" /></tui-root>',
})
class HostComponent {
  readonly collapsed = signal(false);
}

class FakeBreakpointObserver {
  readonly state = new BehaviorSubject<Record<string, boolean>>({});

  observe = (value: string | string[]): Observable<BreakpointState> =>
    this.state.pipe(
      map((matches) => {
        const queries = Array.isArray(value) ? value : [value];
        const breakpoints = Object.fromEntries(queries.map((query) => [query, matches[query] ?? false]));
        return { matches: Object.values(breakpoints).some(Boolean), breakpoints };
      }),
    );

  isMatched = (query: string): boolean => this.state.value[query] ?? false;
}

describe('SidebarNavComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let el: HTMLElement;
  let store: LayoutStore;
  let breakpoints: FakeBreakpointObserver;

  const create = async (collapsed: boolean, canHover = true): Promise<void> => {
    breakpoints.state.next({ '(hover: hover)': canHover });
    fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.collapsed.set(collapsed);
    el = fixture.nativeElement;
    document.body.appendChild(el);
    await fixture.whenStable();
  };

  const buttons = (): HTMLButtonElement[] => Array.from(el.querySelectorAll('nav button'));

  const label = (button: HTMLButtonElement): HTMLElement => button.querySelector(':scope > span:last-child')!;

  const hint = (): HTMLElement | null => document.querySelector('tui-hint');

  const hover = async (button: HTMLElement): Promise<void> => {
    button.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 600));
    await fixture.whenStable();
  };

  afterEach(() => {
    el?.remove();
  });

  beforeEach(async () => {
    breakpoints = new FakeBreakpointObserver();
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [
        provideTaiga(),
        provideRouter([{ path: '**', component: EmptyComponent }]),
        { provide: BreakpointObserver, useValue: breakpoints },
      ],
    }).compileComponents();
    store = TestBed.inject(LayoutStore);
  });

  it('renders a labelled navigation with one button per item', async () => {
    await create(false);

    expect(el.querySelector('nav')?.getAttribute('aria-label')).toBe('Menu główne');
    expect(buttons().length).toBe(store.items.length);
    expect(buttons().map((b) => b.textContent?.trim())).toEqual(store.items.map((item) => item.label));
  });

  it('shows visible labels when expanded', async () => {
    await create(false);

    buttons().forEach((button) => {
      expect(label(button).classList.contains('opacity-0')).toBe(false);
      expect(label(button).classList.contains('truncate')).toBe(true);
    });
  });

  it('visually hides labels without changing the icon position when collapsed', async () => {
    await create(true);

    buttons().forEach((button) => {
      expect(label(button).classList.contains('opacity-0')).toBe(true);
      expect(button.classList.contains('justify-center')).toBe(false);
      expect(button.textContent?.trim()).not.toBe('');
    });
  });

  it('marks the active item with aria-current', async () => {
    await TestBed.inject(Router).navigateByUrl('/notatki');
    await create(false);

    const current = buttons().filter((b) => b.getAttribute('aria-current') === 'page');
    expect(current.length).toBe(1);
    expect(current[0].textContent?.trim()).toBe('Notatki');
  });

  it('has no aria-current without an active item', async () => {
    await create(false);

    expect(buttons().some((b) => b.hasAttribute('aria-current'))).toBe(false);
  });

  it('selects the item on click', async () => {
    await create(false);
    const select = vi.spyOn(store, 'select');

    buttons()[1].click();

    expect(select).toHaveBeenCalledWith(store.items[1].id);
  });

  it('updates aria-current after selecting an item', async () => {
    await create(false);

    buttons()[3].click();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();

    expect(buttons()[3].getAttribute('aria-current')).toBe('page');
  });

  it('shows a tooltip on hover when collapsed', async () => {
    await create(true);

    await hover(buttons()[0]);

    expect(hint()?.textContent).toContain(store.items[0].label);
  });

  it('does not show a tooltip on hover when expanded', async () => {
    await create(false);

    await hover(buttons()[0]);

    expect(hint()).toBeNull();
  });

  it('does not show a tooltip on devices without hover', async () => {
    await create(true, false);

    await hover(buttons()[0]);

    expect(hint()).toBeNull();
  });
});
