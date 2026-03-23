export type Point = { x: number; y: number };

export type BezierHandle = Point;

export type PenAnchor = {
  position: Point;
  inHandle: BezierHandle | null;
  outHandle: BezierHandle | null;
};

export type RectInput = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PolygonPath = {
  outer: Point[];
  holes?: Point[][];
};

export type Bounds = {
  x: number;
  y: number;
  width: number;
  height: number;
};
