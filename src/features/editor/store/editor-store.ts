import { create } from 'zustand';
import { applyBooleanToPaths } from '../geometry/boolean-ops';
import { shapeToPolygonPaths } from '../geometry/shape-to-paths';
import type { PenAnchor, RectInput } from '../model/geometry-types';
import { createOperationRecord, createPathShape, createPenPathShape, createRectShape, createTextShape } from '../model/shape-factories';
import type { BooleanOperationType, OperationRecord } from '../model/operation-types';
import type { Shape, TextShape, ToolMode, ViewMode } from '../model/shape-types';
import { resetIds } from '../utils/ids';
import { createHistorySnapshot, type HistorySnapshot } from './history';
import { createStore } from 'zustand/vanilla';

type EditorState = {
  tool: ToolMode;
  viewMode: ViewMode;
  shapes: Record<string, Shape>;
  shapeOrder: string[];
  selectedIds: string[];
  operationStack: OperationRecord[];
  historyPast: HistorySnapshot[];
  historyFuture: HistorySnapshot[];
  pendingDragSnapshot: HistorySnapshot | null;
  createRect: (input: RectInput) => string;
  createPenPath: (input: { anchors: PenAnchor[]; closed: true }) => string;
  createText: (input: { x: number; y: number; content: string }) => string;
  updateText: (id: string, patch: Partial<Pick<TextShape, 'content' | 'fontSize' | 'fontFamily' | 'fontWeight' | 'textAlign' | 'fill'>>) => void;
  deleteShape: (id: string) => void;
  updatePenAnchor: (id: string, anchorIndex: number, position: { x: number; y: number }) => void;
  updatePenHandle: (id: string, anchorIndex: number, handle: 'inHandle' | 'outHandle', position: { x: number; y: number } | null) => void;
  selectShape: (id: string, additive?: boolean) => void;
  clearSelection: () => void;
  beginDragSelection: () => void;
  moveSelectedBy: (dx: number, dy: number) => void;
  endDragSelection: () => void;
  applyBoolean: (type: BooleanOperationType) => string | null;
  setTool: (tool: ToolMode) => void;
  setViewMode: (mode: ViewMode) => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
  toggleVisibility: (id: string) => void;
};

const baseUiState = {
  tool: 'select' as ToolMode,
  viewMode: 'all' as ViewMode,
  selectedIds: [] as string[],
  historyPast: [] as HistorySnapshot[],
  historyFuture: [] as HistorySnapshot[],
  pendingDragSnapshot: null as HistorySnapshot | null,
};

function withHistory(state: EditorState): HistorySnapshot {
  return createHistorySnapshot({
    shapes: state.shapes,
    shapeOrder: state.shapeOrder,
    selectedIds: state.selectedIds,
    operationStack: state.operationStack,
    tool: state.tool,
    viewMode: state.viewMode,
  });
}

function collectShapePaths(shape: Shape) {
  return shapeToPolygonPaths(shape);
}

function translatePoint<T extends { x: number; y: number }>(point: T, dx: number, dy: number): T {
  return { ...point, x: point.x + dx, y: point.y + dy };
}

function translateShape(shape: Shape, dx: number, dy: number): Shape {
  if (shape.kind === 'rect') {
    return { ...shape, x: shape.x + dx, y: shape.y + dy };
  }

  if (shape.kind === 'text') {
    return { ...shape, x: shape.x + dx, y: shape.y + dy };
  }

  if (shape.kind === 'pen-path') {
    return {
      ...shape,
      anchors: shape.anchors.map((anchor) => ({
        ...anchor,
        position: translatePoint(anchor.position, dx, dy),
        inHandle: anchor.inHandle ? translatePoint(anchor.inHandle, dx, dy) : null,
        outHandle: anchor.outHandle ? translatePoint(anchor.outHandle, dx, dy) : null,
      })),
    };
  }

  return {
    ...shape,
    paths: shape.paths.map((path) => ({
      ...path,
      outer: path.outer.map((point) => translatePoint(point, dx, dy)),
      holes: path.holes?.map((hole) => hole.map((point) => translatePoint(point, dx, dy))),
    })),
  };
}

function buildInitialState(seed: boolean) {
  resetIds();
  if (!seed) {
    return {
      ...baseUiState,
      shapes: {},
      shapeOrder: [],
      operationStack: [],
    };
  }

  const source1 = createRectShape({ x: 80, y: 70, width: 180, height: 120 });
  const source2 = createRectShape({ x: 180, y: 120, width: 180, height: 120 }, [source1]);
  const shapes = [source1, source2];
  return {
    ...baseUiState,
    shapes: Object.fromEntries(shapes.map((shape) => [shape.id, shape])),
    shapeOrder: shapes.map((shape) => shape.id),
    operationStack: [
      createOperationRecord('create-rect', [], source1.id),
      createOperationRecord('create-rect', [], source2.id),
    ],
  };
}

function pushHistory(state: EditorState) {
  return [...state.historyPast, withHistory(state)];
}

function restoreSnapshot(snapshot: HistorySnapshot) {
  return {
    shapes: snapshot.shapes,
    shapeOrder: snapshot.shapeOrder,
    selectedIds: snapshot.selectedIds,
    operationStack: snapshot.operationStack,
    tool: snapshot.tool,
    viewMode: snapshot.viewMode,
  };
}

function createEditorState(set: any, get: any, seed: boolean): EditorState {
  return {
    ...buildInitialState(seed),
    createRect: (input) => {
      const state = get() as EditorState;
      const shapes = state.shapeOrder.map((id) => state.shapes[id]);
      const rect = createRectShape(input, shapes);
      const operation = createOperationRecord('create-rect', [], rect.id);
      set({
        shapes: { ...state.shapes, [rect.id]: rect },
        shapeOrder: [...state.shapeOrder, rect.id],
        selectedIds: [rect.id],
        operationStack: [...state.operationStack, operation],
        historyPast: pushHistory(state),
        historyFuture: [],
      });
      return rect.id;
    },
    createPenPath: (input) => {
      const state = get() as EditorState;
      const shapes = state.shapeOrder.map((id) => state.shapes[id]);
      const penPath = createPenPathShape({ anchors: input.anchors, shapes });
      const operation = createOperationRecord('create-pen', [], penPath.id);
      set({
        shapes: { ...state.shapes, [penPath.id]: penPath },
        shapeOrder: [...state.shapeOrder, penPath.id],
        selectedIds: [penPath.id],
        operationStack: [...state.operationStack, operation],
        historyPast: pushHistory(state),
        historyFuture: [],
      });
      return penPath.id;
    },
    createText: (input) => {
      const state = get() as EditorState;
      const shapes = state.shapeOrder.map((id) => state.shapes[id]);
      const text = createTextShape({ ...input, shapes });
      const operation = createOperationRecord('create-text', [], text.id);
      set({
        shapes: { ...state.shapes, [text.id]: text },
        shapeOrder: [...state.shapeOrder, text.id],
        selectedIds: [text.id],
        operationStack: [...state.operationStack, operation],
        historyPast: pushHistory(state),
        historyFuture: [],
      });
      return text.id;
    },
    updateText: (id, patch) => {
      const state = get() as EditorState;
      const shape = state.shapes[id];
      if (!shape || shape.kind !== 'text') return;
      set({
        shapes: { ...state.shapes, [id]: { ...shape, ...patch } },
        historyPast: pushHistory(state),
        historyFuture: [],
      });
    },
    deleteShape: (id) => {
      const state = get() as EditorState;
      if (!state.shapes[id]) return;
      const nextShapes = { ...state.shapes };
      delete nextShapes[id];
      set({
        shapes: nextShapes,
        shapeOrder: state.shapeOrder.filter((shapeId) => shapeId !== id),
        selectedIds: state.selectedIds.filter((shapeId) => shapeId !== id),
        historyPast: pushHistory(state),
        historyFuture: [],
      });
    },
    updatePenAnchor: (id, anchorIndex, position) => {
      const state = get() as EditorState;
      const shape = state.shapes[id];
      if (!shape || shape.kind !== 'pen-path' || !shape.anchors[anchorIndex]) return;

      const currentAnchor = shape.anchors[anchorIndex];
      const dx = position.x - currentAnchor.position.x;
      const dy = position.y - currentAnchor.position.y;

      const anchors = shape.anchors.map((anchor, index) =>
        index === anchorIndex
          ? {
              ...anchor,
              position,
              inHandle: anchor.inHandle ? translatePoint(anchor.inHandle, dx, dy) : null,
              outHandle: anchor.outHandle ? translatePoint(anchor.outHandle, dx, dy) : null,
            }
          : anchor,
      );

      set({
        shapes: { ...state.shapes, [id]: { ...shape, anchors } },
      });
    },
    updatePenHandle: (id, anchorIndex, handle, position) => {
      const state = get() as EditorState;
      const shape = state.shapes[id];
      if (!shape || shape.kind !== 'pen-path' || !shape.anchors[anchorIndex]) return;

      const anchors = shape.anchors.map((anchor, index) =>
        index === anchorIndex
          ? {
              ...anchor,
              [handle]: position,
            }
          : anchor,
      );

      set({
        shapes: { ...state.shapes, [id]: { ...shape, anchors } },
      });
    },
    selectShape: (id, additive = false) => {
      const state = get() as EditorState;
      set({
        selectedIds: additive
          ? state.selectedIds.includes(id)
            ? state.selectedIds.filter((selectedId) => selectedId !== id)
            : [...state.selectedIds, id]
          : [id],
      });
    },
    clearSelection: () => set({ selectedIds: [] }),
    beginDragSelection: () => {
      const state = get() as EditorState;
      if (state.pendingDragSnapshot || state.selectedIds.length === 0) return;
      set({ pendingDragSnapshot: withHistory(state) });
    },
    moveSelectedBy: (dx, dy) => {
      const state = get() as EditorState;
      const nextShapes = { ...state.shapes };
      let moved = false;
      state.selectedIds.forEach((id) => {
        const shape = nextShapes[id];
        if (!shape) return;
        nextShapes[id] = translateShape(shape, dx, dy);
        moved = true;
      });
      if (!moved) return;
      set({
        shapes: nextShapes,
      });
    },
    endDragSelection: () => {
      const state = get() as EditorState;
      if (!state.pendingDragSnapshot) return;
      const changed = state.shapeOrder.some((id) => {
        const current = state.shapes[id];
        const before = state.pendingDragSnapshot?.shapes[id];
        return JSON.stringify(current) !== JSON.stringify(before);
      });
      set({
        historyPast: changed ? [...state.historyPast, state.pendingDragSnapshot] : state.historyPast,
        historyFuture: changed ? [] : state.historyFuture,
        pendingDragSnapshot: null,
      });
    },
    applyBoolean: (type) => {
      const state = get() as EditorState;
      const selectedShapes = state.selectedIds.map((id) => state.shapes[id]).filter(Boolean);
      if (selectedShapes.length < 2 || selectedShapes.some((shape) => shape.kind === 'text')) return null;

      const ordered = type === 'subtract'
        ? [...selectedShapes]
        : [...selectedShapes];
      const paths = applyBooleanToPaths(type, ordered.map(collectShapePaths));
      if (paths.length === 0) return null;

      const operation = createOperationRecord(type, ordered.map((shape) => shape.id), 'pending');
      const result = createPathShape({
        paths,
        shapes: state.shapeOrder.map((id) => state.shapes[id]).filter((shape) => !ordered.some((item) => item.id === shape.id)),
      });
      operation.outputId = result.id;

      const removedIds = new Set(ordered.map((shape) => shape.id));
      const remainingShapes = Object.fromEntries(
        Object.entries(state.shapes).filter(([id]) => !removedIds.has(id)),
      );
      const remainingOrder = state.shapeOrder.filter((id) => !removedIds.has(id));

      set({
        shapes: { ...remainingShapes, [result.id]: result },
        shapeOrder: [...remainingOrder, result.id],
        selectedIds: [result.id],
        operationStack: [...state.operationStack, operation],
        historyPast: pushHistory(state),
        historyFuture: [],
      });
      return result.id;
    },
    setTool: (tool) => set({ tool }),
    setViewMode: (viewMode) => set({ viewMode }),
    undo: () => {
      const state = get() as EditorState;
      const previous = state.historyPast.at(-1);
      if (!previous) return;
      const currentSnapshot = withHistory(state);
      set({
        ...restoreSnapshot(previous),
        historyPast: state.historyPast.slice(0, -1),
        historyFuture: [currentSnapshot, ...state.historyFuture],
      });
    },
    redo: () => {
      const state = get() as EditorState;
      const next = state.historyFuture[0];
      if (!next) return;
      const currentSnapshot = withHistory(state);
      set({
        ...restoreSnapshot(next),
        historyPast: [...state.historyPast, currentSnapshot],
        historyFuture: state.historyFuture.slice(1),
      });
    },
    reset: () => set(buildInitialState(seed)),
    toggleVisibility: (id) => {
      const state = get() as EditorState;
      const shape = state.shapes[id];
      if (!shape) return;
      set({
        shapes: { ...state.shapes, [id]: { ...shape, visible: !shape.visible } },
        historyPast: pushHistory(state),
        historyFuture: [],
      });
    },
  };
}

export function createEditorStore(seed = false) {
  return createStore<EditorState>((set, get) => createEditorState(set, get, seed));
}

export const useEditorStore = create<EditorState>((set, get) => createEditorState(set, get, true));

export type { EditorState };
