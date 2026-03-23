import type { Shape } from '../model/shape-types';

export function getOrderedShapes(shapes: Record<string, Shape>, shapeOrder: string[]) {
  return shapeOrder.map((id) => shapes[id]).filter(Boolean);
}
