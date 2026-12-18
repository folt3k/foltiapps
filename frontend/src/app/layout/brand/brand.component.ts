import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TuiIcon } from '@taiga-ui/core';

@Component({
  selector: 'fa-brand',
  imports: [RouterLink, TuiIcon],
  templateUrl: './brand.component.html',
})
export class BrandComponent {}
