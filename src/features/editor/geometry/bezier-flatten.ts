import type { PenAnchor, Point, PolygonPath } from '../model/geometry-types';

export const FLATTEN_TOLERANCE = 4;

function cubicPoint(a: Point, b: Point, c: Point, d: Point, t: number): Point {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * a.x + 3 * mt2 * t * b.x + 3 * mt * t2 * c.x + t2 * t * d.x,
    y: mt2 * mt * a.y + 3 * mt2 * t * b.y + 3 * mt * t2 * c.y + t2 * t * d.y,
  };
}

function distance(a: Point, b: Point) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function segmentSteps(current: PenAnchor, next: PenAnchor) {
  const estimate =
    distance(current.position, current.outHandle ?? current.position) +
    distance(current.outHandle ?? current.position, next.inHandle ?? next.position) +
    distance(next.inHandle ?? next.position, next.position);
  return Math.max(1, Math.ceil(estimate / FLATTEN_TOLERANCE));
}

function flattenSegment(current: PenAnchor, next: PenAnchor) {
  const start = current.position;
  const control1 = current.outHandle ?? start;
  const control2 = next.inHandle ?? next.position;
  const end = next.position;
  const steps = segmentSteps(current, next);

  const points: Point[] = [];
  for (let index = 0; index < steps; index += 1) {
    const t = index / steps;
    points.push(cubicPoint(start, control1, control2, end, t));
  }
  return points;
}

export function flattenPenContour(anchors: PenAnchor[]): PolygonPath[] {
  if (anchors.length < 3) return [];

  const outer = anchors.flatMap((anchor, index) => {
    const next = anchors[(index + 1) % anchors.length];
    return flattenSegment(anchor, next);
  });

  if (outer.length < 3) return [];
  return [{ outer }];
}
