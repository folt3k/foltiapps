import { provideTaiga } from '@taiga-ui/core';
import { tuiInputNumberOptionsProvider } from '@taiga-ui/kit';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { apiRequestInterceptor, authInterceptor } from './shared/interceptors';
import { AuthService } from './shared/auth/auth.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideTaiga({ mode: 'light' }),
    tuiInputNumberOptionsProvider({ min: 0 }),
    provideHttpClient(withInterceptors([apiRequestInterceptor, authInterceptor])),
    provideAppInitializer(() => inject(AuthService).restoreSession()),
  ],
};
