import { Routes } from '@angular/router';

import { authGuard } from './shared/auth/auth.guard';
import { guestGuard } from './shared/auth/guest.guard';
import { ShellComponent } from './layout/shell/shell.component';

export const routes: Routes = [
  {
    path: 'logowanie',
    canMatch: [guestGuard],
    loadComponent: () => import('./modules/login/login.container').then((m) => m.LoginContainer),
  },
  {
    path: '',
    canMatch: [authGuard],
    component: ShellComponent,
    children: [
      {
        path: '',
        redirectTo: 'zadania',
        pathMatch: 'full',
      },
      {
        path: 'planowanie-wydatkow',
        loadComponent: () => import('./modules/expenser/expenser.container').then((m) => m.ExpenserContainer),
      },
      {
        path: 'lista-zakupow',
        loadComponent: () =>
          import('./modules/shopping-list/shopping-list.container').then((m) => m.ShoppingListContainer),
      },
      {
        path: 'zadania',
        loadComponent: () =>
          import('./modules/todo-list/todo-list.container').then((m) => m.TodoListContainer),
      },
      {
        path: 'budzet-domowy',
        loadComponent: () =>
          import('./modules/home-budget/home-budget.container').then((m) => m.HomeBudgetContainer),
      },
      {
        path: 'notatki',
        loadComponent: () => import('./modules/notes/notes.container').then((m) => m.NotesContainer),
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
