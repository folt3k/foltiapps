import { inject, Service } from '@angular/core';
import { TuiPortalContext } from '@taiga-ui/cdk/portals';
import { TuiToastOptions, TuiToastService } from '@taiga-ui/kit';
import { PolymorpheusContent } from '@taiga-ui/polymorpheus';
import { Subscription } from 'rxjs';

const DEFAULT_OPTIONS: Partial<TuiToastOptions<unknown>> = {
  autoClose: 5000,
  block: 'end',
};

@Service()
export class ToastService {
  private toasts = inject(TuiToastService);
  private current: Subscription | null = null;

  open<T>(
    content: PolymorpheusContent<TuiPortalContext<TuiToastOptions<T>>>,
    options: Partial<TuiToastOptions<T>> = {},
  ): void {
    this.close();
    this.current = this.toasts.open(content, { ...DEFAULT_OPTIONS, ...options }).subscribe();
  }

  close(): void {
    this.current?.unsubscribe();
    this.current = null;
  }
}
