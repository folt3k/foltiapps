import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'zadania',
    pathMatch: 'full',
  },
  {
    path: 'wydatki-miesieczne',
    loadComponent: () => import('./modules/expenser/expenser.container').then((m) => m.ExpenserContainer),
  },
  {
    path: 'lista-zakupow',
    loadComponent: () =>
      import('./modules/shopping-list/shopping-list.container').then((m) => m.ShoppingListContainer),
  },
  {
    path: 'zadania',
    loadComponent: () => import('./modules/todo-list/todo-list.container').then((m) => m.TodoListContainer),
  },
  {
    path: 'budzet-domowy',
    loadComponent: () =>
      import('./modules/home-budget/home-budget.container').then((m) => m.HomeBudgetContainer),
  },
];
