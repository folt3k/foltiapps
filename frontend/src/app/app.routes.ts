import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'wydatki-miesieczne',
    loadComponent: () => import('./modules/expenser/expenser.component').then((m) => m.ExpenserComponent),
  },
];
