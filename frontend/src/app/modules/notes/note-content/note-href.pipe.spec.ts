import { NoteHrefPipe } from './note-href.pipe';

describe('NoteHrefPipe', () => {
  const pipe = new NoteHrefPipe();

  it('returns safe links unchanged', () => {
    expect(pipe.transform('https://example.com')).toBe('https://example.com');
    expect(pipe.transform('mailto:user@example.com')).toBe('mailto:user@example.com');
  });

  it('adds https to links without a scheme', () => {
    expect(pipe.transform('example.com')).toBe('https://example.com');
  });

  it('returns null for unsafe or invalid values', () => {
    expect(pipe.transform('javascript:alert(1)')).toBeNull();
    expect(pipe.transform('/notes')).toBeNull();
    expect(pipe.transform(undefined)).toBeNull();
  });
});
