import { describe, expect, it } from '@jest/globals';
import { distanceM } from '../utils/distance';

describe('distanceM', () => {
  it('returns zero for identical coordinates', () => {
    expect(distanceM(8.5, 124, 8.5, 124)).toBe(0);
  });

  it('calculates a short distance in meters', () => {
    const distance = distanceM(0, 0, 0, 0.001);

    expect(distance).toBeGreaterThan(110);
    expect(distance).toBeLessThan(112);
  });

  it('calculates a longer distance correctly', () => {
    const distance = distanceM(0, 0, 1, 0);

    expect(distance).toBeGreaterThan(111000);
    expect(distance).toBeLessThan(112000);
  });

  it('is symmetric regardless of coordinate order', () => {
    const forward = distanceM(8.5, 124, 8.51, 124.01);
    const reverse = distanceM(8.51, 124.01, 8.5, 124);

    expect(forward).toBeCloseTo(reverse, 8);
  });
});
