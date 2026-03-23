import { describe, expect, it } from 'vitest';
import { anchorsToSvgPath } from './bezier-path';
import type { PenAnchor } from '../model/geometry-types';

const anchors: PenAnchor[] = [
  { position: { x: 100, y: 100 }, inHandle: null, outHandle: { x: 140, y: 80 } },
  { position: { x: 220, y: 110 }, inHandle: { x: 180, y: 80 }, outHandle: null },
  { position: { x: 210, y: 220 }, inHandle: null, outHandle: null },
];

describe('anchorsToSvgPath', () => {
  it('creates a closed svg path for a closed contour', () => {
    expect(anchorsToSvgPath(anchors, true)).toMatch(/Z$/);
  });

  it('returns an empty path for no anchors', () => {
    expect(anchorsToSvgPath([], true)).toBe('');
  });
});
