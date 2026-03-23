import type { PenAnchor, PolygonPath, RectInput } from './geometry-types';

export type ToolMode = 'select' | 'rect' | 'pen' | 'text' | 'pan';
export type ViewMode = 'all';

export type TextAlign = 'left' | 'center' | 'right';

export type BaseShape = {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  fill: string;
  stroke: string;
};

export type RectShape = BaseShape &
  RectInput & {
    kind: 'rect';
  };

export type PenPathShape = BaseShape & {
  kind: 'pen-path';
  anchors: PenAnchor[];
  closed: true;
};

export type PathShape = BaseShape & {
  kind: 'path';
  paths: PolygonPath[];
};

export type TextShape = BaseShape & {
  kind: 'text';
  x: number;
  y: number;
  content: string;
  fontSize: number;
  fontFamily: string;
  fontWeight: number;
  textAlign: TextAlign;
};

export type Shape = RectShape | PenPathShape | PathShape | TextShape;
