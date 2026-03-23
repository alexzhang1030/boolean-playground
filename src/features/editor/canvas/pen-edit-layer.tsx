import type { PenPathShape } from '../model/shape-types';

type PenEditLayerProps = {
  shape?: PenPathShape;
  onAnchorMouseDown: (event: React.MouseEvent<SVGCircleElement>, anchorIndex: number) => void;
  onHandleMouseDown: (
    event: React.MouseEvent<SVGCircleElement>,
    anchorIndex: number,
    handle: 'inHandle' | 'outHandle',
  ) => void;
};

export function PenEditLayer({ shape, onAnchorMouseDown, onHandleMouseDown }: PenEditLayerProps) {
  if (!shape) return null;

  return (
    <g className="pen-edit-layer">
      {shape.anchors.map((anchor, index) => (
        <g key={`${shape.id}-anchor-${index}`}>
          {anchor.inHandle ? (
            <line
              className="pen-handle-line"
              x1={anchor.position.x}
              y1={anchor.position.y}
              x2={anchor.inHandle.x}
              y2={anchor.inHandle.y}
              pointerEvents="none"
            />
          ) : null}
          {anchor.outHandle ? (
            <line
              className="pen-handle-line"
              x1={anchor.position.x}
              y1={anchor.position.y}
              x2={anchor.outHandle.x}
              y2={anchor.outHandle.y}
              pointerEvents="none"
            />
          ) : null}
          {anchor.inHandle ? (
            <circle
              className="pen-handle-point"
              cx={anchor.inHandle.x}
              cy={anchor.inHandle.y}
              r={4}
              onMouseDown={(event) => onHandleMouseDown(event, index, 'inHandle')}
            />
          ) : null}
          {anchor.outHandle ? (
            <circle
              className="pen-handle-point"
              cx={anchor.outHandle.x}
              cy={anchor.outHandle.y}
              r={4}
              onMouseDown={(event) => onHandleMouseDown(event, index, 'outHandle')}
            />
          ) : null}
          <circle
            className="pen-anchor-point"
            cx={anchor.position.x}
            cy={anchor.position.y}
            r={5}
            onMouseDown={(event) => onAnchorMouseDown(event, index)}
          />
        </g>
      ))}
    </g>
  );
}
