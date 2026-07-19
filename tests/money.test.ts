import { describe, expect, it } from 'vitest';
import { baisaToOMRString, formatOMR, parseOMRToBaisa } from '@/lib/money';

describe('baisaToOMRString', () => {
  it('formats three decimal places (OMR = 1000 baisa)', () => {
    expect(baisaToOMRString(245_500)).toBe('245.500');
    expect(baisaToOMRString(0)).toBe('0.000');
    expect(baisaToOMRString(5)).toBe('0.005');
    expect(baisaToOMRString(1_000)).toBe('1.000');
  });

  it('groups thousands and handles negatives', () => {
    expect(baisaToOMRString(1_234_567)).toBe('1,234.567');
    expect(baisaToOMRString(-220_000)).toBe('-220.000');
  });
});

describe('formatOMR', () => {
  it('uses the Arabic symbol for ar and OMR for en', () => {
    expect(formatOMR(245_500, 'ar')).toBe('245.500 ر.ع');
    expect(formatOMR(245_500, 'en')).toBe('OMR 245.500');
  });
});

describe('parseOMRToBaisa', () => {
  it('parses common user input', () => {
    expect(parseOMRToBaisa('245.500')).toBe(245_500);
    expect(parseOMRToBaisa('245.5')).toBe(245_500);
    expect(parseOMRToBaisa('245')).toBe(245_000);
    expect(parseOMRToBaisa('1,200')).toBe(1_200_000);
    expect(parseOMRToBaisa('0.005')).toBe(5);
  });

  it('rejects invalid input', () => {
    expect(parseOMRToBaisa('')).toBeNull();
    expect(parseOMRToBaisa('abc')).toBeNull();
    expect(parseOMRToBaisa('1.2345')).toBeNull(); // more than 3 decimals
    expect(parseOMRToBaisa('1.2.3')).toBeNull();
  });

  it('round-trips with the formatter', () => {
    expect(parseOMRToBaisa(baisaToOMRString(987_654))).toBe(987_654);
  });
});
