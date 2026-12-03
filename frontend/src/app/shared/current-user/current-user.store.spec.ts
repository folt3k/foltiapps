import { TestBed } from '@angular/core/testing';
import { CurrentUserStore } from './current-user.store';

describe('CurrentUserStore', () => {
  let store: CurrentUserStore;

  beforeEach(() => {
    store = TestBed.inject(CurrentUserStore);
  });

  it('domyślnie nie ma użytkownika', () => {
    expect(store.user()).toBeNull();
  });

  it('setUser ustawia i nadpisuje użytkownika', () => {
    const first = { id: 1, name: 'Jan', email: 'jan@example.com', family: { id: 2 } };
    const second = { id: 3, name: 'Anna', email: 'anna@example.com', family: { id: 4 } };

    store.setUser(first);
    expect(store.user()).toEqual(first);

    store.setUser(second);
    expect(store.user()).toEqual(second);
  });
});
