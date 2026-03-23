import type { Bounds, Point, PolygonPath } from '../model/geometry-types';

function collectPoints(paths: PolygonPath[]): Point[] {
  return paths.flatMap((path) => [path.outer, ...(path.holes ?? [])]).flat();
}

export function getPathsBounds(paths: PolygonPath[]): Bounds | null {
  const points = collectPoints(paths);
  if (points.length === 0) return null;

  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}
