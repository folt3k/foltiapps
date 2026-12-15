import { MaskitoPostprocessor, maskitoTransform } from '@maskito/core';
import { CAPITALIZE_INPUT_MASK, capitalizeFirstLetter } from './capitalize-input-mask.utils';

describe('capitalize input mask utils', () => {
  describe('capitalizeFirstLetter', () => {
    it('should capitalize the first letter', () => {
      expect(capitalizeFirstLetter('milk')).toBe('Milk');
    });

    it('should only change the first letter', () => {
      expect(capitalizeFirstLetter('milk and bread')).toBe('Milk and bread');
    });

    it('should keep the rest of the text unchanged', () => {
      expect(capitalizeFirstLetter('mILK')).toBe('MILK');
    });

    it('should return an empty string unchanged', () => {
      expect(capitalizeFirstLetter('')).toBe('');
    });

    it('should return already capitalized text unchanged', () => {
      expect(capitalizeFirstLetter('Milk')).toBe('Milk');
    });

    it('should capitalize Polish diacritic letters', () => {
      expect(capitalizeFirstLetter('ćwiczenia')).toBe('Ćwiczenia');
      expect(capitalizeFirstLetter('łódź')).toBe('Łódź');
      expect(capitalizeFirstLetter('żółw')).toBe('Żółw');
    });

    it('should capitalize the first letter after leading spaces', () => {
      expect(capitalizeFirstLetter('  milk')).toBe('  Milk');
    });

    it('should capitalize the first letter after leading whitespace characters', () => {
      expect(capitalizeFirstLetter('\t\nmilk')).toBe('\t\nMilk');
    });

    it('should not change text starting with a digit', () => {
      expect(capitalizeFirstLetter('2 milk')).toBe('2 milk');
    });

    it('should not change text starting with a punctuation mark', () => {
      expect(capitalizeFirstLetter('-milk')).toBe('-milk');
    });

    it('should return whitespace only text unchanged', () => {
      expect(capitalizeFirstLetter('   ')).toBe('   ');
    });

    it('should not change a letter whose uppercase form has more than one character', () => {
      expect(capitalizeFirstLetter('ßtraße')).toBe('ßtraße');
    });

    it('should not change the length of the value', () => {
      const values = ['milk', '  łódź', 'ßa', 'ǆ', ''];
      values.forEach((value) => expect(capitalizeFirstLetter(value)).toHaveLength(value.length));
    });
  });

  describe('CAPITALIZE_INPUT_MASK', () => {
    const postprocessor = (): MaskitoPostprocessor => CAPITALIZE_INPUT_MASK.postprocessors![0];

    it('should accept any value', () => {
      const mask = CAPITALIZE_INPUT_MASK.mask as RegExp;
      expect(mask.test('')).toBe(true);
      expect(mask.test('any text 123 !@#')).toBe(true);
      expect(mask.test('multi\nline')).toBe(true);
    });

    it('should have a single postprocessor', () => {
      expect(CAPITALIZE_INPUT_MASK.postprocessors).toHaveLength(1);
    });

    it('should capitalize the value in the postprocessor', () => {
      const result = postprocessor()(
        { value: 'milk', selection: [4, 4] },
        { value: 'mil', selection: [3, 3] },
      );
      expect(result.value).toBe('Milk');
    });

    it('should keep the selection in the postprocessor', () => {
      const result = postprocessor()(
        { value: '  milk', selection: [2, 5] },
        { value: '', selection: [0, 0] },
      );
      expect(result).toEqual({ value: '  Milk', selection: [2, 5] });
    });

    it('should leave an empty value unchanged in the postprocessor', () => {
      const result = postprocessor()({ value: '', selection: [0, 0] }, { value: 'm', selection: [1, 1] });
      expect(result).toEqual({ value: '', selection: [0, 0] });
    });

    it('should capitalize the value with maskitoTransform', () => {
      expect(maskitoTransform('milk', CAPITALIZE_INPUT_MASK)).toBe('Milk');
      expect(maskitoTransform(' żółw', CAPITALIZE_INPUT_MASK)).toBe(' Żółw');
      expect(maskitoTransform('123 abc', CAPITALIZE_INPUT_MASK)).toBe('123 abc');
    });
  });
});
