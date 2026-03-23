import { describe, expect, it } from 'vitest';
import { unionRectangles, subtractRectangles, intersectRectangles, xorRectangles } from './boolean-ops';
import { getPathsArea } from './area';
import { getPathsBounds } from './bounds';
import { rectToPolygonPath } from './rect-to-polygon';

const rectA = { x: 10, y: 10, width: 100, height: 80 };
const rectB = { x: 60, y: 30, width: 100, height: 80 };

describe('boolean geometry', () => {
  it('converts a rect to a polygon path', () => {
    expect(rectToPolygonPath(rectA).outer).toEqual([
      { x: 10, y: 10 },
      { x: 110, y: 10 },
      { x: 110, y: 90 },
      { x: 10, y: 90 },
    ]);
  });

  it('unions rectangles into a larger area', () => {
    const result = unionRectangles([rectA, rectB]);
    expect(getPathsArea(result)).toBe(13000);
    expect(getPathsBounds(result)).toEqual({ x: 10, y: 10, width: 150, height: 100 });
  });

  it('subtracts overlapping rectangles', () => {
    const result = subtractRectangles(rectA, [rectB]);
    expect(getPathsArea(result)).toBe(5000);
    expect(result).toHaveLength(1);
  });

  it('intersects rectangles', () => {
    const result = intersectRectangles([rectA, rectB]);
    expect(getPathsArea(result)).toBe(3000);
    expect(getPathsBounds(result)).toEqual({ x: 60, y: 30, width: 50, height: 60 });
  });

  it('xors rectangles into two disjoint regions', () => {
    const result = xorRectangles([rectA, rectB]);
    expect(getPathsArea(result)).toBe(10000);
    expect(result.length).toBeGreaterThanOrEqual(1);
  });
});
