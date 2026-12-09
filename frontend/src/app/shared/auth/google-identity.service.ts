import { DOCUMENT, inject, Service } from '@angular/core';
import { environment } from '../../../environments/environment';
import { GoogleAccountsId, GoogleIdentityWindow } from './google-identity.types';

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

@Service()
export class GoogleIdentityService {
  private document = inject(DOCUMENT);
  private ready: Promise<GoogleAccountsId> | null = null;
  private initialized = false;
  private credentialHandler: ((credential: string) => void) | null = null;

  async renderButton(element: HTMLElement, onCredential: (credential: string) => void): Promise<void> {
    const accountsId = await this.load();
    this.credentialHandler = onCredential;
    if (!this.initialized) {
      accountsId.initialize({
        client_id: environment.googleClientId,
        callback: (response) => this.credentialHandler?.(response.credential),
        ux_mode: 'popup',
        auto_select: false,
        use_fedcm_for_button: true,
        context: 'signin',
      });
      this.initialized = true;
    }
    accountsId.renderButton(element, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'signin_with',
      shape: 'pill',
      locale: 'pl',
    });
  }

  releaseButton(onCredential: (credential: string) => void): void {
    if (this.credentialHandler === onCredential) {
      this.credentialHandler = null;
    }
  }

  disableAutoSelect(): void {
    this.accountsId()?.disableAutoSelect();
  }

  private load(): Promise<GoogleAccountsId> {
    if (!this.ready) {
      this.ready = new Promise<GoogleAccountsId>((resolve, reject) => {
        const existing = this.accountsId();
        if (existing) {
          resolve(existing);
          return;
        }
        const script = this.document.createElement('script');
        script.src = GSI_SCRIPT_SRC;
        script.async = true;
        script.onload = () => {
          const accountsId = this.accountsId();
          if (accountsId) {
            resolve(accountsId);
          } else {
            this.fail(script, reject);
          }
        };
        script.onerror = () => this.fail(script, reject);
        this.document.head.appendChild(script);
      });
    }
    return this.ready;
  }

  private fail(script: HTMLScriptElement, reject: (reason: Error) => void): void {
    script.remove();
    this.ready = null;
    reject(new Error('Google Identity Services could not be loaded.'));
  }

  private accountsId(): GoogleAccountsId | undefined {
    const view = this.document.defaultView as (Window & GoogleIdentityWindow) | null;
    return view?.google?.accounts?.id;
  }
}
