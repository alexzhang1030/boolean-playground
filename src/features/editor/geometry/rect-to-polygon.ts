import type { PolygonPath, RectInput } from '../model/geometry-types';

export function rectToPolygonPath(rect: RectInput): PolygonPath {
  return {
    outer: [
      { x: rect.x, y: rect.y },
      { x: rect.x + rect.width, y: rect.y },
      { x: rect.x + rect.width, y: rect.y + rect.height },
      { x: rect.x, y: rect.y + rect.height },
    ],
  };
}
