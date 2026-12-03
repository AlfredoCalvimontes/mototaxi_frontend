import { describe, expect, test } from 'vitest';

import { centerOf } from '@/lib/geo';

describe('centerOf', () => {
  test('is the middle of the box around the points', () => {
    expect(
      centerOf([
        [-10.9, -65.4],
        [-10.7, -65.2],
      ]),
    ).toEqual([expect.closeTo(-10.8), expect.closeTo(-65.3)]);
  });

  test('is nothing without points', () => {
    expect(centerOf([])).toBeNull();
  });
});
