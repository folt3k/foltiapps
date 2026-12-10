import { afterNextRender, Component, DestroyRef, ElementRef, inject, output, viewChild } from '@angular/core';
import { GoogleIdentityService } from '../../../shared/auth/google-identity.service';

@Component({
  selector: 'fa-google-sign-in-button',
  templateUrl: './google-sign-in-button.component.html',
})
export class GoogleSignInButtonComponent {
  readonly credential = output<string>();
  readonly failed = output<void>();

  private googleIdentityService = inject(GoogleIdentityService);
  private container = viewChild.required<ElementRef<HTMLElement>>('container');
  private destroyed = false;
  private readonly handleCredential = (credential: string) => {
    if (!this.destroyed) {
      this.credential.emit(credential);
    }
  };

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.googleIdentityService.releaseButton(this.handleCredential);
    });

    afterNextRender(() => {
      this.googleIdentityService.renderButton(this.container().nativeElement, this.handleCredential).catch(() => {
        if (!this.destroyed) {
          this.failed.emit();
        }
      });
    });
  }
}
