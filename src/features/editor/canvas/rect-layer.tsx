import type { RectShape } from '../model/shape-types';
import { SELECTION_STROKE } from '../utils/colors';

type RectLayerProps = {
  rects: RectShape[];
  selectedIds: string[];
  onShapeMouseDown: (event: React.MouseEvent<SVGRectElement>, id: string) => void;
  onShapeClick: (event: React.MouseEvent<SVGRectElement>, id: string) => void;
};

export function RectLayer({ rects, selectedIds, onShapeMouseDown, onShapeClick }: RectLayerProps) {
  return (
    <g>
      {rects.filter((rect) => rect.visible).map((rect) => {
        const selected = selectedIds.includes(rect.id);
        return (
          <rect
            key={rect.id}
            data-testid={rect.name.toLowerCase().replace('rect ', 'shape-source-')}
            x={rect.x}
            y={rect.y}
            width={rect.width}
            height={rect.height}
            fill={rect.fill}
            stroke={selected ? SELECTION_STROKE : rect.stroke}
            strokeWidth={selected ? 3 : 2}
            onMouseDown={(event) => onShapeMouseDown(event, rect.id)}
            onClick={(event) => onShapeClick(event, rect.id)}
          />
        );
      })}
    </g>
  );
}
