import { Service, signal } from '@angular/core';
import { CurrentUserDto } from '@api';

@Service()
export class CurrentUserStore {
  private _user = signal<CurrentUserDto | null>(null);

  user = this._user.asReadonly();

  setUser(user: CurrentUserDto): void {
    this._user.set(user);
  }
}
