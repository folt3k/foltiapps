import { Pipe, PipeTransform } from '@angular/core';
import { safeLinkHref } from '../notes.utils';

@Pipe({
  name: 'noteHref',
})
export class NoteHrefPipe implements PipeTransform {
  transform(href: unknown): string | null {
    return safeLinkHref(href);
  }
}
