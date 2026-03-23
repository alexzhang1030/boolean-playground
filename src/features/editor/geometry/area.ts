import type { Point, PolygonPath } from '../model/geometry-types';

function ringArea(points: Point[]) {
  let area = 0;
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    area += current.x * next.y - next.x * current.y;
  }
  return Math.abs(area / 2);
}

export function getPathsArea(paths: PolygonPath[]) {
  return paths.reduce((total, path) => {
    const holeArea = (path.holes ?? []).reduce((sum, hole) => sum + ringArea(hole), 0);
    return total + ringArea(path.outer) - holeArea;
  }, 0);
}
