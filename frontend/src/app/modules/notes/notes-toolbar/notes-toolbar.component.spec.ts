import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { NotesToolbarComponent } from './notes-toolbar.component';
import { NotesStore } from '../notes.store';

describe('NotesToolbarComponent', () => {
  let fixture: ComponentFixture<NotesToolbarComponent>;
  let component: NotesToolbarComponent;
  let el: HTMLElement;
  let store: NotesStore;

  const input = (): HTMLInputElement => el.querySelector('input[aria-label="Szukaj notatek"]')!;

  const type = (value: string): void => {
    input().value = value;
    input().dispatchEvent(new Event('input'));
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [NotesToolbarComponent],
      providers: [provideTaiga()],
    }).compileComponents();
    store = TestBed.inject(NotesStore);
    store.setNotes({
      pinned: [],
      others: [
        {
          id: 1,
          title: 'Shopping',
          content: { type: 'doc' },
          pinned: false,
          position: null,
          createdAt: '2026-12-01T10:00:00Z',
          updatedAt: '2026-12-01T10:00:00Z',
        },
      ],
    });
    fixture = TestBed.createComponent(NotesToolbarComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders a labelled search field inside a search landmark', () => {
    expect(el.querySelector('[role="search"] input')).toBe(input());
    expect(input().getAttribute('aria-label')).toBe('Szukaj notatek');
  });

  it('uses a text input with a search keyboard hint', () => {
    expect(input().type).toBe('text');
    expect(input().getAttribute('inputmode')).toBe('search');
    expect(input().getAttribute('enterkeyhint')).toBe('search');
  });

  it('updates the query after a debounce', () => {
    type('shop');
    vi.advanceTimersByTime(199);
    expect(store.query()).toBe('');
    vi.advanceTimersByTime(1);
    expect(store.query()).toBe('shop');
  });

  it('only applies the last value typed within the debounce window', () => {
    const setQuery = vi.spyOn(store, 'setQuery');
    type('s');
    vi.advanceTimersByTime(100);
    type('sh');
    vi.advanceTimersByTime(200);
    expect(setQuery).toHaveBeenCalledTimes(1);
    expect(store.query()).toBe('sh');
  });

  it('clears the query immediately on escape', () => {
    type('shop');
    vi.advanceTimersByTime(200);
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(store.query()).toBe('');
    expect(input().value).toBe('');
  });

  it('clear focuses the input when requested', () => {
    type('shop');
    vi.advanceTimersByTime(200);
    component.clear(true);
    expect(store.query()).toBe('');
    expect(document.activeElement).toBe(input());
  });

  it('starts with the current store query', () => {
    store.setQuery('milk');
    const another = TestBed.createComponent(NotesToolbarComponent);
    expect(another.componentInstance.search.value).toBe('milk');
  });

  it('announces the number of results only while searching', () => {
    const live = el.querySelector('[aria-live="polite"]')!;
    expect(live.textContent?.trim()).toBe('');
    store.setQuery('shop');
    fixture.detectChanges();
    expect(live.textContent?.trim()).toBe('Znaleziono: 1');
  });

  it('emits add on the add button click', () => {
    const add = vi.fn();
    component.add.subscribe(add);
    const button = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Dodaj notatkę'),
    )!;
    button.click();
    expect(add).toHaveBeenCalled();
  });
});
