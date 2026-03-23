import { describe, expect, it } from 'vitest';
import { getShapeMetrics } from './shape-metrics';
import type { PenPathShape } from '../model/shape-types';

const samplePenShape: PenPathShape = {
  id: 'shape-pen-1',
  kind: 'pen-path',
  name: 'Shape 1',
  visible: true,
  locked: false,
  fill: 'rgba(69, 161, 255, 0.28)',
  stroke: '#52a8ff',
  closed: true,
  anchors: [
    { position: { x: 100, y: 100 }, inHandle: null, outHandle: { x: 140, y: 80 } },
    { position: { x: 220, y: 110 }, inHandle: { x: 180, y: 80 }, outHandle: null },
    { position: { x: 210, y: 220 }, inHandle: null, outHandle: null },
  ],
};

describe('getShapeMetrics', () => {
  it('derives width height area and perimeter for a pen path', () => {
    const metrics = getShapeMetrics(samplePenShape);
    expect(metrics.bounds).not.toBeNull();
    expect(metrics.bounds?.width).toBeGreaterThan(0);
    expect(metrics.bounds?.height).toBeGreaterThan(0);
    expect(metrics.area).toBeGreaterThan(0);
    expect(metrics.perimeter).toBeGreaterThan(0);
  });
});
