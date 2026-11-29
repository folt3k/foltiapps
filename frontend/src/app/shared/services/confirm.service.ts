import { inject, Service } from '@angular/core';
import { TuiDialogService } from '@taiga-ui/core';
import { TUI_CONFIRM, TuiConfirmData } from '@taiga-ui/kit';
import { Observable } from 'rxjs';

@Service()
export class ConfirmService {
  private dialogs = inject(TuiDialogService);

  confirmRemove(label: string, content = 'Tej operacji nie można cofnąć.'): Observable<boolean> {
    const data: TuiConfirmData = {
      content,
      yes: 'Usuń',
      no: 'Anuluj',
      appearance: 'primary-destructive',
    };
    return this.dialogs.open<boolean>(TUI_CONFIRM, { label, size: 's', data });
  }
}
