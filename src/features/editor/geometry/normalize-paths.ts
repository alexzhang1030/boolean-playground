import type { Point, PolygonPath } from '../model/geometry-types';

type Ring = number[][];
type Polygon = Ring[];
type MultiPolygon = Polygon[];

function toPoint(point: number[]): Point {
  return { x: point[0], y: point[1] };
}

function normalizeRing(ring: Ring): Point[] {
  const points = ring.map(toPoint);
  if (points.length > 1) {
    const first = points[0];
    const last = points[points.length - 1];
    if (first.x === last.x && first.y === last.y) {
      points.pop();
    }
  }
  return points;
}

export function normalizeMultiPolygon(multiPolygon: MultiPolygon): PolygonPath[] {
  return multiPolygon
    .filter((polygon) => polygon.length > 0)
    .map((polygon) => ({
      outer: normalizeRing(polygon[0]),
      holes: polygon.slice(1).map(normalizeRing).filter((ring) => ring.length > 0),
    }))
    .filter((path) => path.outer.length > 0);
}
