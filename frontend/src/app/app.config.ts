import { provideTaiga } from '@taiga-ui/core';
import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { apiRequestInterceptor } from './shared/interceptors';
import { provideServiceWorker } from '@angular/service-worker';
import { CurrentUserService } from './shared/current-user/current-user.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideTaiga(),
    provideHttpClient(withInterceptors([apiRequestInterceptor])),
    provideAppInitializer(() => inject(CurrentUserService).loadCurrentUser()),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
