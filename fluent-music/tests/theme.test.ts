import { describe, expect, it } from 'vitest';
import { ACCENT_COLORS, resolveAccent, setNativeAccent, SYSTEM_ACCENT } from '../src/lib/theme';

describe('accent colors', () => {
  it('offers 15 distinct colors (+ the custom picker = two even rows of 8)', () => {
    expect(ACCENT_COLORS).toHaveLength(15);
    expect(new Set(ACCENT_COLORS.map((c) => c.hex.toLowerCase())).size).toBe(15);
  });

  it('uses the accent read from Windows when it is known', () => {
    expect(setNativeAccent('#d47800')).toBe(true);
    expect(resolveAccent(SYSTEM_ACCENT)).toBe('#D47800');
    expect(setNativeAccent('#D47800')).toBe(false); // unchanged: no re-render needed
    expect(setNativeAccent('not a color')).toBe(true);
  });

  it('keeps a picked color as it is', () => {
    expect(resolveAccent('#10893E')).toBe('#10893E');
  });
});
