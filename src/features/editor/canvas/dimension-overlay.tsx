import { getShapeMetrics } from '../geometry/shape-metrics';
import type { PenPathShape } from '../model/shape-types';

type DimensionOverlayProps = {
  shape?: PenPathShape;
};

export function DimensionOverlay({ shape }: DimensionOverlayProps) {
  if (!shape) return null;

  const metrics = getShapeMetrics(shape);
  if (!metrics.bounds) return null;

  const { x, y, width, height } = metrics.bounds;
  const topY = y - 24;
  const rightX = x + width + 24;

  return (
    <g className="dimension-overlay" pointerEvents="none">
      <line className="dimension-line" x1={x} y1={topY} x2={x + width} y2={topY} />
      <text className="dimension-label" x={x + width / 2} y={topY - 6} textAnchor="middle">
        {Math.round(width)}
      </text>
      <line className="dimension-line" x1={rightX} y1={y} x2={rightX} y2={y + height} />
      <text className="dimension-label" x={rightX + 10} y={y + height / 2} dominantBaseline="middle">
        {Math.round(height)}
      </text>
    </g>
  );
}
