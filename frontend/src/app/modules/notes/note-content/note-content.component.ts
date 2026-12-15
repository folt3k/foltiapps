import { Component, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NoteContent } from '../notes.models';
import { NoteHrefPipe } from './note-href.pipe';

@Component({
  selector: 'fa-note-content',
  imports: [NgTemplateOutlet, NoteHrefPipe],
  templateUrl: './note-content.component.html',
})
export class NoteContentComponent {
  content = input.required<NoteContent>();
  headingLevel = input<3 | 4>(4);
  interactiveLinks = input(true);
}
