import { useMemo, useRef, useState } from 'react';
import { anchorsToSvgPath } from '../geometry/bezier-path';
import type { PenAnchor } from '../model/geometry-types';
import { Grid } from './grid';
import { RectLayer } from './rect-layer';
import { PenLayer } from './pen-layer';
import { PenEditLayer } from './pen-edit-layer';
import { TextLayer } from './text-layer';
import { TextEditorOverlay } from './text-editor-overlay';
import { ResultLayer } from './result-layer';
import { DimensionOverlay } from './dimension-overlay';
import { InteractionOverlay } from './interaction-overlay';
import { useEditorStore } from '../store/editor-store';
import { getOrderedShapes } from '../store/selectors';

const PEN_CLOSE_RADIUS = 14;
const PEN_HANDLE_THRESHOLD = 2;

function normalizeRect(start: { x: number; y: number }, current: { x: number; y: number }) {
  return {
    x: Math.min(start.x, current.x),
    y: Math.min(start.y, current.y),
    width: Math.abs(current.x - start.x),
    height: Math.abs(current.y - start.y),
  };
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function SvgCanvas() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [draftRect, setDraftRect] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [draftPenAnchors, setDraftPenAnchors] = useState<PenAnchor[] | null>(null);
  const [pendingPenAnchorIndex, setPendingPenAnchorIndex] = useState<number | null>(null);
  const [editingPenTarget, setEditingPenTarget] = useState<{
    shapeId: string;
    anchorIndex: number;
    handle: 'position' | 'inHandle' | 'outHandle';
  } | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingTextValue, setEditingTextValue] = useState('');
  const [draggingSelection, setDraggingSelection] = useState(false);
  const shapeMap = useEditorStore((state) => state.shapes);
  const shapeOrder = useEditorStore((state) => state.shapeOrder);
  const shapes = getOrderedShapes(shapeMap, shapeOrder);
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const selectShape = useEditorStore((state) => state.selectShape);
  const clearSelection = useEditorStore((state) => state.clearSelection);
  const beginDragSelection = useEditorStore((state) => state.beginDragSelection);
  const moveSelectedBy = useEditorStore((state) => state.moveSelectedBy);
  const endDragSelection = useEditorStore((state) => state.endDragSelection);
  const createRect = useEditorStore((state) => state.createRect);
  const createPenPath = useEditorStore((state) => state.createPenPath);
  const createText = useEditorStore((state) => state.createText);
  const updateText = useEditorStore((state) => state.updateText);
  const deleteShape = useEditorStore((state) => state.deleteShape);
  const updatePenAnchor = useEditorStore((state) => state.updatePenAnchor);
  const updatePenHandle = useEditorStore((state) => state.updatePenHandle);
  const tool = useEditorStore((state) => state.tool);

  const rects = useMemo(() => shapes.filter((shape) => shape.kind === 'rect'), [shapes]);
  const penPaths = useMemo(() => shapes.filter((shape) => shape.kind === 'pen-path'), [shapes]);
  const texts = useMemo(() => shapes.filter((shape) => shape.kind === 'text'), [shapes]);
  const results = useMemo(() => shapes.filter((shape) => shape.kind === 'path'), [shapes]);
  const selectedShape = selectedIds.length ? shapeMap[selectedIds[selectedIds.length - 1]] : undefined;
  const selectedPenShape = selectedShape?.kind === 'pen-path' ? selectedShape : undefined;
  const editingTextShape = editingTextId ? shapeMap[editingTextId] : undefined;

  const getPoint = (event: React.MouseEvent<SVGSVGElement | SVGRectElement | SVGPathElement | SVGTextElement | SVGCircleElement>) => {
    const svg = svgRef.current;
    const rect = svg?.getBoundingClientRect();
    const viewBox = svg?.viewBox?.baseVal;
    const viewBoxAttr = svg?.getAttribute('viewBox')?.split(/\s+/).map(Number);
    const resolvedViewBox = viewBox
      ? { x: viewBox.x, y: viewBox.y, width: viewBox.width, height: viewBox.height }
      : viewBoxAttr?.length === 4 && viewBoxAttr.every((value) => Number.isFinite(value))
        ? { x: viewBoxAttr[0], y: viewBoxAttr[1], width: viewBoxAttr[2], height: viewBoxAttr[3] }
        : null;

    if (!rect || !resolvedViewBox || rect.width === 0 || rect.height === 0) {
      return {
        x: event.clientX - (rect?.left ?? 0),
        y: event.clientY - (rect?.top ?? 0),
      };
    }

    return {
      x: ((event.clientX - rect.left) / rect.width) * resolvedViewBox.width + resolvedViewBox.x,
      y: ((event.clientY - rect.top) / rect.height) * resolvedViewBox.height + resolvedViewBox.y,
    };
  };

  const getOverlayPoint = (x: number, y: number) => {
    const svg = svgRef.current;
    const rect = svg?.getBoundingClientRect();
    const viewBox = svg?.viewBox?.baseVal;
    const viewBoxAttr = svg?.getAttribute('viewBox')?.split(/\s+/).map(Number);
    const resolvedViewBox = viewBox
      ? { x: viewBox.x, y: viewBox.y, width: viewBox.width, height: viewBox.height }
      : viewBoxAttr?.length === 4 && viewBoxAttr.every((value) => Number.isFinite(value))
        ? { x: viewBoxAttr[0], y: viewBoxAttr[1], width: viewBoxAttr[2], height: viewBoxAttr[3] }
        : null;

    if (!rect || !resolvedViewBox || resolvedViewBox.width === 0 || resolvedViewBox.height === 0) {
      return { x, y };
    }

    return {
      x: ((x - resolvedViewBox.x) / resolvedViewBox.width) * rect.width,
      y: ((y - resolvedViewBox.y) / resolvedViewBox.height) * rect.height,
    };
  };

  const commitEditingText = () => {
    if (!editingTextId) return;
    const nextId = editingTextId;
    const nextValue = editingTextValue.trim();
    setEditingTextId(null);
    setEditingTextValue('');
    if (nextValue.length === 0) {
      deleteShape(nextId);
    } else {
      updateText(nextId, { content: nextValue });
    }
  };

  const handleMouseDown = (event: React.MouseEvent<SVGSVGElement>) => {
    if (editingTextId && event.target === event.currentTarget) {
      commitEditingText();
    }

    const point = getPoint(event);
    if (tool === 'rect') {
      setDragStart(point);
      setDraftRect({ x: point.x, y: point.y, width: 0, height: 0 });
      return;
    }
    if (tool === 'text') {
      if (event.target !== event.currentTarget) {
        return;
      }
      const id = createText({ x: point.x, y: point.y, content: '' });
      setEditingTextId(id);
      setEditingTextValue('');
      return;
    }
    if (tool === 'pen') {
      const currentAnchors = draftPenAnchors ?? [];
      const firstAnchor = currentAnchors[0];
      if (firstAnchor && currentAnchors.length >= 3 && distance(point, firstAnchor.position) <= PEN_CLOSE_RADIUS) {
        createPenPath({ anchors: currentAnchors, closed: true });
        setDraftPenAnchors(null);
        setPendingPenAnchorIndex(null);
        return;
      }

      const nextIndex = currentAnchors.length;
      setDraftPenAnchors([
        ...currentAnchors,
        { position: point, inHandle: null, outHandle: null },
      ]);
      setPendingPenAnchorIndex(nextIndex);
      return;
    }
    if (event.target !== event.currentTarget) return;
    clearSelection();
  };

  const handleShapeMouseDown = (event: React.MouseEvent<SVGRectElement | SVGPathElement | SVGTextElement>, id: string) => {
    event.stopPropagation();
    const additive = event.shiftKey;
    if (additive) {
      return;
    }
    selectShape(id, false);
    beginDragSelection();
    setDragStart(getPoint(event));
    setDraggingSelection(true);
  };

  const handleShapeClick = (event: React.MouseEvent<SVGRectElement | SVGPathElement | SVGTextElement>, id: string) => {
    event.stopPropagation();
    if (editingTextId && editingTextId !== id) {
      commitEditingText();
    }
    selectShape(id, event.shiftKey);
  };

  const handleTextDoubleClick = (event: React.MouseEvent<SVGTextElement>, id: string) => {
    event.stopPropagation();
    if (editingTextId && editingTextId !== id) {
      commitEditingText();
    }
    const shape = shapeMap[id];
    if (!shape || shape.kind !== 'text') return;
    selectShape(id, false);
    setEditingTextId(id);
    setEditingTextValue(shape.content);
  };

  const handleAnchorMouseDown = (event: React.MouseEvent<SVGCircleElement>, anchorIndex: number) => {
    if (!selectedPenShape) return;
    event.stopPropagation();
    selectShape(selectedPenShape.id, false);
    beginDragSelection();
    setEditingPenTarget({ shapeId: selectedPenShape.id, anchorIndex, handle: 'position' });
  };

  const handleHandleMouseDown = (
    event: React.MouseEvent<SVGCircleElement>,
    anchorIndex: number,
    handle: 'inHandle' | 'outHandle',
  ) => {
    if (!selectedPenShape) return;
    event.stopPropagation();
    selectShape(selectedPenShape.id, false);
    beginDragSelection();
    setEditingPenTarget({ shapeId: selectedPenShape.id, anchorIndex, handle });
  };

  const handleMouseMove = (event: React.MouseEvent<SVGSVGElement>) => {
    const point = getPoint(event);
    if (tool === 'rect' && dragStart) {
      setDraftRect(normalizeRect(dragStart, point));
      return;
    }
    if (tool === 'pen' && draftPenAnchors && pendingPenAnchorIndex !== null) {
      const anchor = draftPenAnchors[pendingPenAnchorIndex];
      if (!anchor) return;
      const nextOutHandle = distance(anchor.position, point) > PEN_HANDLE_THRESHOLD ? point : null;
      const nextInHandle = nextOutHandle
        ? {
            x: anchor.position.x - (nextOutHandle.x - anchor.position.x),
            y: anchor.position.y - (nextOutHandle.y - anchor.position.y),
          }
        : null;
      setDraftPenAnchors(
        draftPenAnchors.map((item, index) =>
          index === pendingPenAnchorIndex
            ? { ...item, inHandle: nextInHandle, outHandle: nextOutHandle }
            : item,
        ),
      );
      return;
    }
    if (editingPenTarget) {
      if (editingPenTarget.handle === 'position') {
        updatePenAnchor(editingPenTarget.shapeId, editingPenTarget.anchorIndex, point);
      } else {
        updatePenHandle(editingPenTarget.shapeId, editingPenTarget.anchorIndex, editingPenTarget.handle, point);
      }
      return;
    }
    if (draggingSelection && dragStart) {
      moveSelectedBy(point.x - dragStart.x, point.y - dragStart.y);
      setDragStart(point);
    }
  };

  const handleMouseUp = (event: React.MouseEvent<SVGSVGElement>) => {
    const point = getPoint(event);
    if (tool === 'rect' && dragStart) {
      const rect = normalizeRect(dragStart, point);
      if (rect.width > 0 && rect.height > 0) {
        createRect(rect);
      }
    }
    if (tool === 'pen' && pendingPenAnchorIndex !== null) {
      setPendingPenAnchorIndex(null);
    }
    if (editingPenTarget) {
      endDragSelection();
      setEditingPenTarget(null);
    }
    if (draggingSelection) {
      endDragSelection();
    }
    setDragStart(null);
    setDraftRect(null);
    setDraggingSelection(false);
  };

  const editingOverlayPosition =
    editingTextShape?.kind === 'text' ? getOverlayPoint(editingTextShape.x, editingTextShape.y) : null;

  return (
    <div className="canvas-stage">
      <svg
        ref={svgRef}
        data-testid="svg-canvas"
        className="svg-canvas"
        viewBox="0 0 900 600"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        <rect x={0} y={0} width={900} height={600} fill="#111827" pointerEvents="none" />
        <Grid />
        <RectLayer rects={rects} selectedIds={selectedIds} onShapeMouseDown={handleShapeMouseDown} onShapeClick={handleShapeClick} />
        <PenLayer penPaths={penPaths} selectedIds={selectedIds} onShapeMouseDown={handleShapeMouseDown} onShapeClick={handleShapeClick} />
        <TextLayer
          texts={texts}
          selectedIds={selectedIds}
          onShapeMouseDown={handleShapeMouseDown}
          onShapeClick={handleShapeClick}
          onShapeDoubleClick={handleTextDoubleClick}
        />
        <ResultLayer results={results} selectedIds={selectedIds} onShapeMouseDown={handleShapeMouseDown} onShapeClick={handleShapeClick} />
        {draftPenAnchors?.length ? (
          <g pointerEvents="none">
            <path data-testid="draft-pen-path" d={anchorsToSvgPath(draftPenAnchors, false)} fill="none" stroke="#facc15" strokeWidth={2} strokeDasharray="6 4" />
            {draftPenAnchors.map((anchor, index) => (
              <circle
                key={`draft-anchor-${index}`}
                data-testid={index === 0 ? 'draft-pen-start' : undefined}
                cx={anchor.position.x}
                cy={anchor.position.y}
                r={index === 0 && draftPenAnchors.length >= 3 ? PEN_CLOSE_RADIUS : 5}
                fill={index === 0 && draftPenAnchors.length >= 3 ? 'rgba(250, 204, 21, 0.18)' : '#f8fafc'}
                stroke="#facc15"
                strokeWidth={2}
              />
            ))}
          </g>
        ) : null}
        <PenEditLayer shape={selectedPenShape} onAnchorMouseDown={handleAnchorMouseDown} onHandleMouseDown={handleHandleMouseDown} />
        <DimensionOverlay shape={selectedPenShape} />
        <InteractionOverlay draftRect={draftRect} />
      </svg>
      {editingTextShape?.kind === 'text' && editingOverlayPosition ? (
        <TextEditorOverlay
          value={editingTextValue}
          x={editingOverlayPosition.x}
          y={editingOverlayPosition.y}
          fontSize={editingTextShape.fontSize}
          fontFamily={editingTextShape.fontFamily}
          fontWeight={editingTextShape.fontWeight}
          color={editingTextShape.fill}
          textAlign={editingTextShape.textAlign}
          onChange={setEditingTextValue}
          onCommit={commitEditingText}
        />
      ) : null}
    </div>
  );
}
