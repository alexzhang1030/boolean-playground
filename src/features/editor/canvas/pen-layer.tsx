import { anchorsToSvgPath } from '../geometry/bezier-path';
import type { PenPathShape } from '../model/shape-types';

type PenLayerProps = {
  penPaths: PenPathShape[];
  selectedIds: string[];
  onShapeMouseDown: (event: React.MouseEvent<SVGPathElement>, id: string) => void;
  onShapeClick: (event: React.MouseEvent<SVGPathElement>, id: string) => void;
};

export function PenLayer({ penPaths, selectedIds, onShapeMouseDown, onShapeClick }: PenLayerProps) {
  return (
    <g>
      {penPaths.filter((shape) => shape.visible).map((shape) => (
        <path
          key={shape.id}
          data-testid="pen-path"
          d={anchorsToSvgPath(shape.anchors, shape.closed)}
          fill={shape.fill}
          stroke={selectedIds.includes(shape.id) ? '#facc15' : shape.stroke}
          strokeWidth={selectedIds.includes(shape.id) ? 3 : 2}
          onMouseDown={(event) => onShapeMouseDown(event, shape.id)}
          onClick={(event) => onShapeClick(event, shape.id)}
        />
      ))}
    </g>
  );
}
