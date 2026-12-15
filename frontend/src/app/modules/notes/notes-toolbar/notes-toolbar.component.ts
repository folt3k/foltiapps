import { Component, ElementRef, inject, output, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { TuiButton, TuiInput, TuiTextfield } from '@taiga-ui/core';
import { NotesStore } from '../notes.store';

const SEARCH_DEBOUNCE_MS = 200;

@Component({
  selector: 'fa-notes-toolbar',
  imports: [ReactiveFormsModule, TuiTextfield, TuiInput, TuiButton],
  templateUrl: './notes-toolbar.component.html',
})
export class NotesToolbarComponent {
  store = inject(NotesStore);

  add = output<void>();

  search = new FormControl(this.store.query(), { nonNullable: true });

  private input = viewChild.required<ElementRef<HTMLInputElement>>('searchInput');

  constructor() {
    this.search.valueChanges
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((value) => this.store.setQuery(value));
  }

  clear(focus = false): void {
    this.search.setValue('');
    this.store.setQuery('');
    if (focus) {
      this.input().nativeElement.focus();
    }
  }
}
