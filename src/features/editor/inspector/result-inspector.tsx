import { getPathsArea } from '../geometry/area';
import { getPathsBounds } from '../geometry/bounds';
import type { PathShape } from '../model/shape-types';

export function ResultInspector({ shape }: { shape?: PathShape }) {
  if (!shape) {
    return (
      <section className="panel-section">
        <h3>Path Info</h3>
        <p className="muted">Select a path shape to inspect boolean output.</p>
      </section>
    );
  }

  const bounds = getPathsBounds(shape.paths);
  const area = getPathsArea(shape.paths);

  return (
    <section className="panel-section">
      <h3>Path Info</h3>
      <dl className="inspector-grid">
        <div><dt>Area</dt><dd>{area}</dd></div>
        <div><dt>Paths</dt><dd>{shape.paths.length}</dd></div>
        <div><dt>Bounds</dt><dd>{bounds ? `${bounds.width} × ${bounds.height}` : 'n/a'}</dd></div>
        <div><dt>Kind</dt><dd>{shape.kind}</dd></div>
      </dl>
    </section>
  );
}
