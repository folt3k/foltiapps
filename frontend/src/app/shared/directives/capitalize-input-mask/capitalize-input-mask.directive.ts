import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { Maskito } from '@maskito/core';
import { CAPITALIZE_INPUT_MASK } from './capitalize-input-mask.utils';

@Directive({
  selector: 'input[faCapitalizeInputMask], textarea[faCapitalizeInputMask]',
})
export class CapitalizeInputMaskDirective {
  private readonly maskito = new Maskito(
    inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef).nativeElement,
    CAPITALIZE_INPUT_MASK,
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.maskito.destroy());
  }
}
