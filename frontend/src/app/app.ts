import { TUI_DARK_MODE, TuiButton, TuiRoot } from '@taiga-ui/core';
import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, TuiRoot, TuiButton],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('frontend');

  protected readonly darkMode = inject(TUI_DARK_MODE);

  toggle(): void {
    this.darkMode.update((dark) => !dark);
  }
}
