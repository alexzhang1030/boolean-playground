import polygonClipping from 'polygon-clipping';
import type { PolygonPath, RectInput } from '../model/geometry-types';
import { rectToPolygonPath } from './rect-to-polygon';
import { normalizeMultiPolygon } from './normalize-paths';

type PolygonClippingInput = number[][][][];

function rectToMultiPolygon(rect: RectInput): PolygonClippingInput {
  const path = rectToPolygonPath(rect);
  return [[path.outer.map((point) => [point.x, point.y])]];
}

function pathsToMultiPolygon(paths: PolygonPath[]): PolygonClippingInput {
  return paths.map((path) => [
    path.outer.map((point) => [point.x, point.y]),
    ...(path.holes ?? []).map((hole) => hole.map((point) => [point.x, point.y])),
  ]);
}

function unionAll(inputs: PolygonClippingInput[]) {
  if (inputs.length === 0) return [] as number[][][][];
  const [first, ...rest] = inputs;
  return (polygonClipping.union as any)(first, ...rest) as number[][][][];
}

export function unionRectangles(rects: RectInput[]): PolygonPath[] {
  return normalizeMultiPolygon(unionAll(rects.map(rectToMultiPolygon)));
}

export function subtractRectangles(base: RectInput, subtractors: RectInput[]): PolygonPath[] {
  if (subtractors.length === 0) return [rectToPolygonPath(base)];
  return normalizeMultiPolygon(
    (polygonClipping.difference as any)(rectToMultiPolygon(base), unionAll(subtractors.map(rectToMultiPolygon))) as number[][][][],
  );
}

export function intersectRectangles(rects: RectInput[]): PolygonPath[] {
  if (rects.length === 0) return [];
  const [first, ...rest] = rects.map(rectToMultiPolygon);
  return normalizeMultiPolygon((polygonClipping.intersection as any)(first, ...rest) as number[][][][]);
}

export function xorRectangles(rects: RectInput[]): PolygonPath[] {
  if (rects.length === 0) return [];
  const [first, ...rest] = rects.map(rectToMultiPolygon);
  return normalizeMultiPolygon((polygonClipping.xor as any)(first, ...rest) as number[][][][]);
}

export function unionPaths(paths: PolygonPath[][]): PolygonPath[] {
  const inputs = paths.map(pathsToMultiPolygon);
  return normalizeMultiPolygon(unionAll(inputs));
}

export function applyBooleanToPaths(type: 'union' | 'subtract' | 'intersect' | 'xor', operands: PolygonPath[][]): PolygonPath[] {
  if (operands.length === 0) return [];
  const converted = operands.map(pathsToMultiPolygon);
  if (type === 'union') return normalizeMultiPolygon(unionAll(converted));
  if (type === 'subtract') {
    const [base, ...rest] = converted;
    return normalizeMultiPolygon((polygonClipping.difference as any)(base, unionAll(rest)) as number[][][][]);
  }
  if (type === 'intersect') {
    const [first, ...rest] = converted;
    return normalizeMultiPolygon((polygonClipping.intersection as any)(first, ...rest) as number[][][][]);
  }
  const [first, ...rest] = converted;
  return normalizeMultiPolygon((polygonClipping.xor as any)(first, ...rest) as number[][][][]);
}
