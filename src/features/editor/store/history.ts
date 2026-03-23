import type { OperationRecord } from '../model/operation-types';
import type { Shape, ToolMode, ViewMode } from '../model/shape-types';

export type HistorySnapshot = {
  shapes: Record<string, Shape>;
  shapeOrder: string[];
  selectedIds: string[];
  operationStack: OperationRecord[];
  tool: ToolMode;
  viewMode: ViewMode;
};

export function createHistorySnapshot(state: HistorySnapshot): HistorySnapshot {
  return {
    shapes: structuredClone(state.shapes),
    shapeOrder: [...state.shapeOrder],
    selectedIds: [...state.selectedIds],
    operationStack: [...state.operationStack],
    tool: state.tool,
    viewMode: state.viewMode,
  };
}
