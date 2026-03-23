import { getShapeMetrics } from '../geometry/shape-metrics';
import type { PenPathShape } from '../model/shape-types';

export function PenInspector({ shape }: { shape?: PenPathShape }) {
  if (!shape) {
    return null;
  }

  const metrics = getShapeMetrics(shape);

  return (
    <section className="panel-section">
      <h3>Pen Shape</h3>
      <dl className="inspector-grid">
        <div><dt>Area</dt><dd>{Math.round(metrics.area)}</dd></div>
        <div><dt>Perimeter</dt><dd>{Math.round(metrics.perimeter)}</dd></div>
      </dl>
    </section>
  );
}
