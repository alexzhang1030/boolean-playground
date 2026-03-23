import { flattenPenContour } from './bezier-flatten';
import { rectToPolygonPath } from './rect-to-polygon';
import type { PenAnchor, PolygonPath } from '../model/geometry-types';
import type { Shape } from '../model/shape-types';

type PenLikeShape = {
  kind: 'pen-path';
  anchors: PenAnchor[];
};

export function shapeToPolygonPaths(shape: Shape | PenLikeShape): PolygonPath[] {
  if (shape.kind === 'rect') return [rectToPolygonPath(shape)];
  if (shape.kind === 'pen-path') return flattenPenContour(shape.anchors);
  if (shape.kind === 'text') return [];
  return shape.paths;
}
