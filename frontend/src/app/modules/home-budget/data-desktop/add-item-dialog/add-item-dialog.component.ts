import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TuiAutoFocus } from '@taiga-ui/cdk';
import { TuiButton, TuiDialogContext, TuiInput, TuiNumberFormat, TuiTextfield } from '@taiga-ui/core';
import { TuiInputNumber } from '@taiga-ui/kit';
import { injectContext } from '@taiga-ui/polymorpheus';
import { HomeBudgetCategory } from '@api';
import { HomeBudgetService } from '../../home-budget.service';
import {
  HOME_BUDGET_MAX_AMOUNT,
  HOME_BUDGET_MAX_NAME_LENGTH,
  HOME_BUDGET_MIN_AMOUNT,
} from '../../home-budget.models';
import { CapitalizeInputMaskDirective } from '../../../../shared/directives/capitalize-input-mask/capitalize-input-mask.directive';

export interface HomeBudgetAddItemDialogData {
  category: HomeBudgetCategory;
}

@Component({
  selector: 'fa-home-budget-add-item-dialog',
  imports: [
    ReactiveFormsModule,
    TuiAutoFocus,
    TuiTextfield,
    TuiInputNumber,
    TuiNumberFormat,
    TuiButton,
    TuiInput,
    CapitalizeInputMaskDirective,
  ],
  templateUrl: './add-item-dialog.component.html',
})
export class HomeBudgetAddItemDialogComponent implements OnInit {
  private context = injectContext<TuiDialogContext<void, HomeBudgetAddItemDialogData>>();
  private service = inject(HomeBudgetService);
  private injector = inject(Injector);

  nameInputEl = viewChild<ElementRef<HTMLInputElement>>('nameInputEl');

  lastAdded = signal<string | null>(null);
  placeholder = '';

  ngOnInit() {
    this.placeholder = this.getPlaceholder();
  }

  form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [
        ...(this.isCategoryWithDefaultNameValue() ? [] : [Validators.required]),
        Validators.maxLength(HOME_BUDGET_MAX_NAME_LENGTH),
      ],
    }),
    amount: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(HOME_BUDGET_MIN_AMOUNT),
      Validators.max(HOME_BUDGET_MAX_AMOUNT),
    ]),
  });

  submit(): void {
    let name = this.form.value.name?.trim();
    const amount = this.form.value.amount;

    if (!name && this.isCategoryWithDefaultNameValue()) {
      name = this.placeholder;
    }

    if (this.form.invalid || !name || !amount) {
      this.form.markAllAsTouched();
      return;
    }

    this.service.addItem({ name, amount, category: this.context.data.category }).subscribe();
    this.lastAdded.set(name);
    this.form.reset();
    this.focusName();
  }

  close(): void {
    this.context.completeWith();
  }

  private getPlaceholder(): string {
    switch (this.context.data.category) {
      case HomeBudgetCategory.FIXED_COSTS:
        return 'Zakupy spożywcze';
      case HomeBudgetCategory.ENTERTAINMENT:
        return 'Słodycze';
      default:
        return '';
    }
  }

  private isCategoryWithDefaultNameValue(): boolean {
    return [HomeBudgetCategory.FIXED_COSTS, HomeBudgetCategory.ENTERTAINMENT].includes(
      this.context.data.category,
    );
  }

  private focusName(): void {
    afterNextRender(
      () => {
        this.nameInputEl()?.nativeElement.focus();
      },
      { injector: this.injector },
    );
  }
}
