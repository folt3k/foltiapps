import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Maskito } from '@maskito/core';
import { CapitalizeInputMaskDirective } from './capitalize-input-mask.directive';

@Component({
  imports: [ReactiveFormsModule, CapitalizeInputMaskDirective],
  template: '<input type="text" [formControl]="control" faCapitalizeInputMask />',
})
class HostComponent {
  readonly control = new FormControl('', { nonNullable: true });
}

describe('CapitalizeInputMaskDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let input: HTMLInputElement;

  const type = (value: string): void => {
    input.focus();
    input.value = value;
    input.setSelectionRange(value.length, value.length);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };

  const typeChar = (data: string): void => {
    input.focus();
    const event = new InputEvent('beforeinput', {
      inputType: 'insertText',
      data,
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(event);
    if (!event.defaultPrevented) {
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      input.value = input.value.slice(0, start) + data + input.value.slice(end);
      input.setSelectionRange(start + data.length, start + data.length);
      input.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data, bubbles: true }));
    }
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    input = fixture.nativeElement.querySelector('input');
    await fixture.whenStable();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('should capitalize the first letter when typing a character', async () => {
    typeChar('m');
    await fixture.whenStable();
    expect(input.value).toBe('M');
    expect(host.control.value).toBe('M');
  });

  it('should capitalize only the first letter when typing several characters', async () => {
    'milk'.split('').forEach((char) => typeChar(char));
    await fixture.whenStable();
    expect(input.value).toBe('Milk');
    expect(host.control.value).toBe('Milk');
  });

  it('should capitalize a pasted value', async () => {
    type('milk and bread');
    await fixture.whenStable();
    expect(input.value).toBe('Milk and bread');
    expect(host.control.value).toBe('Milk and bread');
  });

  it('should capitalize Polish diacritic letters', async () => {
    type('łódź');
    await fixture.whenStable();
    expect(host.control.value).toBe('Łódź');
  });

  it('should capitalize the first letter after leading spaces', async () => {
    type('  milk');
    await fixture.whenStable();
    expect(host.control.value).toBe('  Milk');
  });

  it('should not change a value starting with a digit', async () => {
    type('2 milk');
    await fixture.whenStable();
    expect(host.control.value).toBe('2 milk');
  });

  it('should not change the control value set programmatically', async () => {
    host.control.setValue('milk');
    await fixture.whenStable();
    expect(host.control.value).toBe('milk');
  });

  it('should display an existing value set programmatically without changes', async () => {
    host.control.setValue('milk');
    await fixture.whenStable();
    expect(input.value).toBe(host.control.value);
  });

  it('should keep the control pristine and untouched after a programmatic value change', async () => {
    host.control.setValue('milk');
    await fixture.whenStable();
    expect(host.control.pristine).toBe(true);
    expect(host.control.untouched).toBe(true);
  });

  it('should mark the control dirty after the user types', async () => {
    typeChar('m');
    await fixture.whenStable();
    expect(host.control.dirty).toBe(true);
  });

  it('should emit a single value change for a programmatic value', async () => {
    const values: string[] = [];
    host.control.valueChanges.subscribe((value) => values.push(value));
    host.control.setValue('milk');
    await fixture.whenStable();
    expect(values).toEqual(['milk']);
  });

  it('should destroy the mask when the directive is destroyed', async () => {
    const destroySpy = vi.spyOn(Maskito.prototype, 'destroy');
    fixture.destroy();
    expect(destroySpy).toHaveBeenCalledTimes(1);
    destroySpy.mockRestore();
  });

  it('should not capitalize input after the directive is destroyed', () => {
    fixture.destroy();
    typeChar('m');
    expect(input.value).toBe('m');
  });

  it('should capitalize an existing lowercase value after the user edits it', async () => {
    host.control.setValue('milk');
    await fixture.whenStable();
    type('milks');
    await fixture.whenStable();
    expect(host.control.value).toBe('Milks');
  });

  it('should allow clearing the value', async () => {
    type('milk');
    await fixture.whenStable();
    type('');
    await fixture.whenStable();
    expect(host.control.value).toBe('');
  });
});
