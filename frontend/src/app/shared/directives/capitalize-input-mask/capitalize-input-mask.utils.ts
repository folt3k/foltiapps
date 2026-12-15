import { MaskitoOptions } from '@maskito/core';

export const capitalizeFirstLetter = (value: string): string =>
  value.replace(/^(\s*)(\p{L})/u, (match, spaces: string, letter: string) => {
    const upper = letter.toLocaleUpperCase('pl-PL');
    return upper.length === 1 ? spaces + upper : match;
  });

export const CAPITALIZE_INPUT_MASK: MaskitoOptions = {
  mask: /^[\s\S]*$/,
  postprocessors: [({ value, selection }) => ({ value: capitalizeFirstLetter(value), selection })],
};
