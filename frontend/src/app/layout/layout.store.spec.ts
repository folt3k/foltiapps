import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Component } from '@angular/core';
import { LayoutStore } from './layout.store';
import { routes } from '../app.routes';
import { NotesContainer } from '../modules/notes/notes.container';

@Component({ template: '' })
class EmptyComponent {}

describe('LayoutStore', () => {
  let store: LayoutStore;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'notatki', component: EmptyComponent }])],
    });
    store = TestBed.inject(LayoutStore);
    router = TestBed.inject(Router);
  });

  it('contains the notes item', () => {
    expect(store.items.find((e) => e.id === 'notes')).toEqual({
      id: 'notes',
      label: 'Notatki',
      path: 'notatki',
      icon: '@tui.notebook-pen',
    });
  });

  it('navigates to notes and marks the item as active', async () => {
    store.sidebarOpen.set(true);
    store.select('notes');
    await new Promise((resolve) => setTimeout(resolve));
    expect(router.url).toBe('/notatki');
    expect(store.active()).toBe('notes');
    expect(store.sidebarOpen()).toBe(false);
  });

  it('lazily loads the notes container for the notes route', async () => {
    const shell = routes.find((e) => e.path === '' && e.children);
    const route = shell?.children?.find((e) => e.path === 'notatki');
    expect(route?.loadComponent).toBeDefined();
    expect(await route!.loadComponent!()).toBe(NotesContainer);
  });
});
