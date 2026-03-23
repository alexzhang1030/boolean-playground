import type { PenAnchor, PolygonPath, RectInput } from './geometry-types';
import type { BooleanOperationType, OperationRecord } from './operation-types';
import type { PathShape, PenPathShape, RectShape, Shape, TextShape } from './shape-types';
import { createId } from '../utils/ids';
import { RESULT_FILL, RESULT_STROKE, SOURCE_FILL, SOURCE_STROKE } from '../utils/colors';

function getNextName(shapes: Shape[], kind: 'rect' | 'path' | 'text') {
  const count =
    kind === 'rect'
      ? shapes.filter((shape) => shape.kind === 'rect').length + 1
      : kind === 'text'
        ? shapes.filter((shape) => shape.kind === 'text').length + 1
        : shapes.filter((shape) => shape.kind === 'path' || shape.kind === 'pen-path').length + 1;
  return kind === 'rect' ? `Rect ${count}` : kind === 'text' ? `Text ${count}` : `Shape ${count}`;
}

export function createRectShape(input: RectInput, shapes: Shape[] = []): RectShape {
  return {
    id: createId('shape'),
    kind: 'rect',
    name: getNextName(shapes, 'rect'),
    visible: true,
    locked: false,
    fill: SOURCE_FILL,
    stroke: SOURCE_STROKE,
    ...input,
  };
}

export function createPenPathShape(args: {
  anchors: PenAnchor[];
  shapes?: Shape[];
}): PenPathShape {
  return {
    id: createId('shape'),
    kind: 'pen-path',
    name: getNextName(args.shapes ?? [], 'path'),
    visible: true,
    locked: false,
    fill: SOURCE_FILL,
    stroke: SOURCE_STROKE,
    anchors: args.anchors,
    closed: true,
  };
}

export function createPathShape(args: {
  paths: PolygonPath[];
  shapes?: Shape[];
}): PathShape {
  return {
    id: createId('shape'),
    kind: 'path',
    name: getNextName(args.shapes ?? [], 'path'),
    visible: true,
    locked: false,
    fill: RESULT_FILL,
    stroke: RESULT_STROKE,
    paths: args.paths,
  };
}

export function createTextShape(args: {
  x: number;
  y: number;
  content: string;
  shapes?: Shape[];
}): TextShape {
  return {
    id: createId('shape'),
    kind: 'text',
    name: getNextName(args.shapes ?? [], 'text'),
    visible: true,
    locked: false,
    fill: '#f3f4f6',
    stroke: 'transparent',
    x: args.x,
    y: args.y,
    content: args.content,
    fontSize: 24,
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
    fontWeight: 500,
    textAlign: 'left',
  };
}

export function createOperationRecord(type: 'create-rect' | 'create-pen' | 'create-text' | BooleanOperationType, inputIds: string[], outputId: string): OperationRecord {
  return {
    id: createId('op'),
    type,
    inputIds,
    outputId,
    timestamp: Date.now(),
  };
}
