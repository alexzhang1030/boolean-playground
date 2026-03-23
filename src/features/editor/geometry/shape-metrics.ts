import { getPathsArea } from './area';
import { getPathsBounds } from './bounds';
import { shapeToPolygonPaths } from './shape-to-paths';
import type { Point } from '../model/geometry-types';
import type { Shape } from '../model/shape-types';

function ringPerimeter(points: Point[]) {
  if (points.length < 2) return 0;

  let total = 0;
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    total += Math.hypot(next.x - current.x, next.y - current.y);
  }
  return total;
}

export function getShapeMetrics(shape: Shape) {
  const paths = shapeToPolygonPaths(shape);
  const bounds = getPathsBounds(paths);
  const area = getPathsArea(paths);
  const perimeter = paths.reduce((total, path) => {
    const holePerimeter = (path.holes ?? []).reduce((sum, hole) => sum + ringPerimeter(hole), 0);
    return total + ringPerimeter(path.outer) + holePerimeter;
  }, 0);

  return {
    paths,
    bounds,
    area,
    perimeter,
  };
}
