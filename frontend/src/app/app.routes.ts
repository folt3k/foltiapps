import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'wydatki-miesieczne',
    loadComponent: () => import('./modules/expenser/expenser.container').then((m) => m.ExpenserContainer),
  },
  {
    path: 'lista-zakupow',
    loadComponent: () =>
      import('./modules/shopping-list/shopping-list.container').then((m) => m.ShoppingListContainer),
  },
];
