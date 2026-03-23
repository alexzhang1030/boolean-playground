import type { Shape } from '../model/shape-types';

export function SelectionInspector({ shape }: { shape?: Shape }) {
  return (
    <section className="panel-section">
      <h3>Inspector</h3>
      {shape ? (
        <dl className="inspector-grid">
          <div><dt>Name</dt><dd>{shape.name}</dd></div>
          <div><dt>Type</dt><dd>{shape.kind}</dd></div>
          {shape.kind === 'rect' ? (
            <>
              <div><dt>X</dt><dd>{shape.x}</dd></div>
              <div><dt>Y</dt><dd>{shape.y}</dd></div>
              <div><dt>Width</dt><dd>{shape.width}</dd></div>
              <div><dt>Height</dt><dd>{shape.height}</dd></div>
            </>
          ) : shape.kind === 'pen-path' ? (
            <div><dt>Anchors</dt><dd>{shape.anchors.length}</dd></div>
          ) : shape.kind === 'text' ? (
            <>
              <div><dt>X</dt><dd>{shape.x}</dd></div>
              <div><dt>Y</dt><dd>{shape.y}</dd></div>
              <div><dt>Content</dt><dd>{shape.content || '∅'}</dd></div>
            </>
          ) : (
            <div><dt>Paths</dt><dd>{shape.paths.length}</dd></div>
          )}
        </dl>
      ) : (
        <p className="muted">Select a shape to inspect it.</p>
      )}
    </section>
  );
}
