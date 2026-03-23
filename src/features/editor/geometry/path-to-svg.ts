import type { Point, PolygonPath } from '../model/geometry-types';

function pointsToPath(points: Point[]) {
  return points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ') + ' Z';
}

export function polygonPathToSvgPath(path: PolygonPath) {
  const holes = (path.holes ?? []).map(pointsToPath).join(' ');
  return `${pointsToPath(path.outer)} ${holes}`.trim();
}
