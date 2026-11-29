import { DestroyRef, DOCUMENT, inject, Service } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PolymorpheusComponent } from '@taiga-ui/polymorpheus';
import { filter, fromEvent, Observable, Subscription, timer } from 'rxjs';
import { ToastService } from './toast.service';
import { UndoToastComponent, UndoToastData } from '../components/undo-toast/undo-toast.component';

const UNDO_REMOVE_DELAY_MS = 5000;
const UNDO_TOAST = new PolymorpheusComponent(UndoToastComponent);

export interface UndoableRemoval {
  message: string;
  hide: () => void;
  restore: () => void;
  commit: () => Observable<unknown>;
}

interface PendingRemoval {
  removal: UndoableRemoval;
  timer: Subscription;
}

@Service()
export class UndoRemoveService {
  private toast = inject(ToastService);
  private document = inject(DOCUMENT);
  private pending: PendingRemoval | null = null;

  constructor() {
    fromEvent(this.document, 'visibilitychange')
      .pipe(
        filter(() => this.document.visibilityState === 'hidden'),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => this.flush());
  }

  schedule(removal: UndoableRemoval): void {
    this.flush();
    removal.hide();

    const entry: PendingRemoval = {
      removal,
      timer: timer(UNDO_REMOVE_DELAY_MS).subscribe(() => this.commit(entry)),
    };
    this.pending = entry;

    const data: UndoToastData = {
      message: removal.message,
      undo: () => this.undo(entry),
    };
    this.toast.open(UNDO_TOAST, { data, autoClose: UNDO_REMOVE_DELAY_MS });
  }

  flush(): void {
    if (this.pending) {
      this.pending.timer.unsubscribe();
      this.commit(this.pending);
    }
  }

  private undo(entry: PendingRemoval): void {
    if (this.pending !== entry) {
      return;
    }
    entry.timer.unsubscribe();
    this.pending = null;
    entry.removal.restore();
  }

  private commit(entry: PendingRemoval): void {
    if (this.pending === entry) {
      this.pending = null;
    }
    entry.removal.commit().subscribe({
      error: () => entry.removal.restore(),
    });
  }
}
