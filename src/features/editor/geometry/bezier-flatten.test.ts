import { describe, expect, it } from 'vitest';
import { flattenPenContour } from './bezier-flatten';
import type { PenAnchor } from '../model/geometry-types';

const anchors: PenAnchor[] = [
  { position: { x: 100, y: 100 }, inHandle: null, outHandle: { x: 140, y: 80 } },
  { position: { x: 220, y: 110 }, inHandle: { x: 180, y: 80 }, outHandle: null },
  { position: { x: 210, y: 220 }, inHandle: null, outHandle: null },
];

describe('flattenPenContour', () => {
  it('returns deterministic polygon output for the same input', () => {
    expect(flattenPenContour(anchors)).toEqual(flattenPenContour(anchors));
  });

  it('returns no geometry for fewer than three anchors', () => {
    expect(flattenPenContour(anchors.slice(0, 2))).toEqual([]);
  });
});
