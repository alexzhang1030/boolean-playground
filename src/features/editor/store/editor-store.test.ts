import { describe, expect, it } from 'vitest';
import { createEditorStore } from './editor-store';

describe('editor store', () => {
  it('creates a rectangle and records the operation', () => {
    const store = createEditorStore();
    store.getState().createRect({ x: 10, y: 20, width: 50, height: 40 });

    const state = store.getState();
    expect(state.shapeOrder).toHaveLength(1);
    expect(state.operationStack.at(-1)?.type).toBe('create-rect');
  });

  it('creates a text object with default styling', () => {
    const store = createEditorStore();
    const id = store.getState().createText({ x: 120, y: 160, content: 'Hello' });

    const shape = store.getState().shapes[id];
    expect(shape.kind).toBe('text');
    if (shape.kind !== 'text') throw new Error('expected text');
    expect(shape.content).toBe('Hello');
    expect(shape.fontSize).toBeGreaterThan(0);
  });

  it('updates text content with undo and redo support', () => {
    const store = createEditorStore();
    const id = store.getState().createText({ x: 120, y: 160, content: 'Hello' });

    store.getState().updateText(id, { content: 'Updated' });
    let shape = store.getState().shapes[id];
    if (shape.kind !== 'text') throw new Error('expected text');
    expect(shape.content).toBe('Updated');

    store.getState().undo();
    shape = store.getState().shapes[id];
    if (shape.kind !== 'text') throw new Error('expected text');
    expect(shape.content).toBe('Hello');

    store.getState().redo();
    shape = store.getState().shapes[id];
    if (shape.kind !== 'text') throw new Error('expected text');
    expect(shape.content).toBe('Updated');
  });

  it('deletes text shapes with undo and redo support', () => {
    const store = createEditorStore();
    const id = store.getState().createText({ x: 120, y: 160, content: 'Hello' });

    store.getState().deleteShape(id);
    expect(store.getState().shapes[id]).toBeUndefined();

    store.getState().undo();
    expect(store.getState().shapes[id]).toBeTruthy();

    store.getState().redo();
    expect(store.getState().shapes[id]).toBeUndefined();
  });

  it('creates a closed pen-authored shape', () => {
    const store = createEditorStore();
    const id = store.getState().createPenPath({
      anchors: [
        { position: { x: 100, y: 100 }, inHandle: null, outHandle: { x: 140, y: 80 } },
        { position: { x: 220, y: 110 }, inHandle: { x: 180, y: 80 }, outHandle: null },
        { position: { x: 210, y: 220 }, inHandle: null, outHandle: null },
      ],
      closed: true,
    });

    const shape = store.getState().shapes[id];
    expect(shape.kind).toBe('pen-path');
    expect(shape.name).toMatch(/shape/i);
  });

  it('treats a drag sequence as a single undoable operation', () => {
    const store = createEditorStore();
    const id = store.getState().createRect({ x: 0, y: 0, width: 40, height: 30 });

    store.getState().selectShape(id);
    store.getState().beginDragSelection();
    store.getState().moveSelectedBy(10, 0);
    store.getState().moveSelectedBy(5, 5);
    store.getState().endDragSelection();

    let shape = store.getState().shapes[id];
    if (shape.kind !== 'rect') throw new Error('expected rect');
    expect(shape.x).toBe(15);
    expect(shape.y).toBe(5);

    store.getState().undo();
    shape = store.getState().shapes[id];
    if (shape.kind !== 'rect') throw new Error('expected rect');
    expect(shape.x).toBe(0);
    expect(shape.y).toBe(0);
  });

  it('moves pen-path shapes by translating anchors and handles', () => {
    const store = createEditorStore();
    const id = store.getState().createPenPath({
      anchors: [
        { position: { x: 100, y: 100 }, inHandle: null, outHandle: { x: 140, y: 80 } },
        { position: { x: 220, y: 110 }, inHandle: { x: 180, y: 80 }, outHandle: null },
        { position: { x: 210, y: 220 }, inHandle: null, outHandle: null },
      ],
      closed: true,
    });

    store.getState().selectShape(id);
    store.getState().beginDragSelection();
    store.getState().moveSelectedBy(20, 10);
    store.getState().endDragSelection();

    const shape = store.getState().shapes[id];
    if (shape.kind !== 'pen-path') throw new Error('expected pen-path');
    expect(shape.anchors[0].position).toEqual({ x: 120, y: 110 });
    expect(shape.anchors[0].outHandle).toEqual({ x: 160, y: 90 });
  });

  it('treats pen anchor drags as a single undoable gesture', () => {
    const store = createEditorStore();
    const id = store.getState().createPenPath({
      anchors: [
        { position: { x: 100, y: 100 }, inHandle: null, outHandle: { x: 140, y: 80 } },
        { position: { x: 220, y: 110 }, inHandle: { x: 180, y: 80 }, outHandle: null },
        { position: { x: 210, y: 220 }, inHandle: null, outHandle: null },
      ],
      closed: true,
    });

    store.getState().beginDragSelection();
    store.getState().updatePenAnchor(id, 0, { x: 120, y: 105 });
    store.getState().updatePenAnchor(id, 0, { x: 130, y: 110 });
    store.getState().endDragSelection();

    let shape = store.getState().shapes[id];
    if (shape.kind !== 'pen-path') throw new Error('expected pen-path');
    expect(shape.anchors[0].position).toEqual({ x: 130, y: 110 });

    store.getState().undo();
    shape = store.getState().shapes[id];
    if (shape.kind !== 'pen-path') throw new Error('expected pen-path');
    expect(shape.anchors[0].position).toEqual({ x: 100, y: 100 });
  });

  it('updates pen handles directly', () => {
    const store = createEditorStore();
    const id = store.getState().createPenPath({
      anchors: [
        { position: { x: 100, y: 100 }, inHandle: null, outHandle: { x: 140, y: 80 } },
        { position: { x: 220, y: 110 }, inHandle: { x: 180, y: 80 }, outHandle: null },
        { position: { x: 210, y: 220 }, inHandle: null, outHandle: null },
      ],
      closed: true,
    });

    store.getState().updatePenHandle(id, 1, 'outHandle', { x: 250, y: 150 });
    const shape = store.getState().shapes[id];
    if (shape.kind !== 'pen-path') throw new Error('expected pen-path');
    expect(shape.anchors[1].outHandle).toEqual({ x: 250, y: 150 });
  });

  it('moves generic path shapes by translation after boolean replacement', () => {
    const store = createEditorStore();
    const a = store.getState().createRect({ x: 10, y: 10, width: 100, height: 80 });
    const b = store.getState().createRect({ x: 60, y: 30, width: 100, height: 80 });

    store.getState().selectShape(a);
    store.getState().selectShape(b, true);
    const resultId = store.getState().applyBoolean('union');
    if (!resultId) throw new Error('expected boolean result');

    store.getState().beginDragSelection();
    store.getState().moveSelectedBy(15, 5);
    store.getState().endDragSelection();

    const shape = store.getState().shapes[resultId];
    if (shape.kind !== 'path') throw new Error('expected path');
    expect(shape.paths[0].outer[0]).toEqual({ x: 25, y: 15 });
  });

  it('uses pen-path geometry in destructive booleans', () => {
    const store = createEditorStore();
    const rectId = store.getState().createRect({ x: 80, y: 80, width: 120, height: 120 });
    const penId = store.getState().createPenPath({
      anchors: [
        { position: { x: 150, y: 60 }, inHandle: null, outHandle: null },
        { position: { x: 240, y: 140 }, inHandle: null, outHandle: null },
        { position: { x: 160, y: 240 }, inHandle: null, outHandle: null },
      ],
      closed: true,
    });

    store.getState().selectShape(rectId);
    store.getState().selectShape(penId, true);
    const resultId = store.getState().applyBoolean('union');

    expect(resultId).toBeTruthy();
    expect(store.getState().shapes[rectId]).toBeUndefined();
    expect(store.getState().shapes[penId]).toBeUndefined();
    expect(store.getState().shapes[resultId!].kind).toBe('path');
  });

  it('replaces operated shapes with one normal shape and supports undo/redo', () => {
    const store = createEditorStore();
    const a = store.getState().createRect({ x: 10, y: 10, width: 100, height: 80 });
    const b = store.getState().createRect({ x: 60, y: 30, width: 100, height: 80 });

    store.getState().selectShape(a);
    store.getState().selectShape(b, true);
    const resultId = store.getState().applyBoolean('union');

    expect(resultId).toBeTruthy();
    expect(store.getState().shapes[a]).toBeUndefined();
    expect(store.getState().shapes[b]).toBeUndefined();
    expect(store.getState().shapeOrder).toHaveLength(1);
    expect(store.getState().shapes[resultId!].kind).toBe('path');

    store.getState().undo();
    expect(store.getState().shapes[a]).toBeTruthy();
    expect(store.getState().shapes[b]).toBeTruthy();
    expect(store.getState().shapes[resultId!]).toBeUndefined();

    store.getState().redo();
    expect(store.getState().shapes[a]).toBeUndefined();
    expect(store.getState().shapes[b]).toBeUndefined();
    expect(store.getState().shapes[resultId!].kind).toBe('path');
  });
});
