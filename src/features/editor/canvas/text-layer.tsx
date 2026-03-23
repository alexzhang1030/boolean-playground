import type { TextShape } from '../model/shape-types';

type TextLayerProps = {
  texts: TextShape[];
  selectedIds: string[];
  onShapeMouseDown: (event: React.MouseEvent<SVGTextElement>, id: string) => void;
  onShapeClick: (event: React.MouseEvent<SVGTextElement>, id: string) => void;
  onShapeDoubleClick?: (event: React.MouseEvent<SVGTextElement>, id: string) => void;
};

function textAnchorFor(align: TextShape['textAlign']) {
  return align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
}

export function TextLayer({ texts, selectedIds, onShapeMouseDown, onShapeClick, onShapeDoubleClick }: TextLayerProps) {
  return (
    <g>
      {texts.filter((shape) => shape.visible).map((shape) => {
        const selected = selectedIds.includes(shape.id);
        return (
          <text
            key={shape.id}
            data-testid="text-shape"
            x={shape.x}
            y={shape.y}
            fill={shape.fill}
            fontSize={shape.fontSize}
            fontFamily={shape.fontFamily}
            fontWeight={shape.fontWeight}
            textAnchor={textAnchorFor(shape.textAlign)}
            stroke={selected ? '#facc15' : 'none'}
            strokeWidth={selected ? 0.5 : 0}
            paintOrder="stroke"
            onMouseDown={(event) => onShapeMouseDown(event, shape.id)}
            onClick={(event) => onShapeClick(event, shape.id)}
            onDoubleClick={(event) => onShapeDoubleClick?.(event, shape.id)}
          >
            {shape.content}
          </text>
        );
      })}
    </g>
  );
}
