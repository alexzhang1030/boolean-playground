import { polygonPathToSvgPath } from '../geometry/path-to-svg';
import type { PathShape } from '../model/shape-types';

type ResultLayerProps = {
  results: PathShape[];
  selectedIds: string[];
  onShapeMouseDown: (event: React.MouseEvent<SVGPathElement>, id: string) => void;
  onShapeClick: (event: React.MouseEvent<SVGPathElement>, id: string) => void;
};

export function ResultLayer({ results, selectedIds, onShapeMouseDown, onShapeClick }: ResultLayerProps) {
  return (
    <g fillRule="evenodd">
      {results.filter((shape) => shape.visible).flatMap((shape) =>
        shape.paths.map((path, index) => (
          <path
            key={`${shape.id}-${index}`}
            data-testid="result-path"
            d={polygonPathToSvgPath(path)}
            fill={shape.fill}
            stroke={selectedIds.includes(shape.id) ? '#facc15' : shape.stroke}
            strokeWidth={selectedIds.includes(shape.id) ? 3 : 2}
            onMouseDown={(event) => onShapeMouseDown(event, shape.id)}
            onClick={(event) => onShapeClick(event, shape.id)}
          />
        )),
      )}
    </g>
  );
}
