import { getOrderedShapes } from '../store/selectors';
import { useEditorStore } from '../store/editor-store';

export function LeftPanel() {
  const shapeMap = useEditorStore((state) => state.shapes);
  const shapeOrder = useEditorStore((state) => state.shapeOrder);
  const shapes = getOrderedShapes(shapeMap, shapeOrder);
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const selectShape = useEditorStore((state) => state.selectShape);
  const toggleVisibility = useEditorStore((state) => state.toggleVisibility);

  return (
    <aside className="panel left-panel">
      <section className="panel-section">
        <h2>Objects</h2>
        <ul className="layer-list">
          {shapes.map((shape) => (
            <li key={shape.id} className={selectedIds.includes(shape.id) ? 'selected' : ''}>
              <button onClick={() => selectShape(shape.id)}>{shape.name}</button>
              <button aria-label={`toggle ${shape.name}`} onClick={() => toggleVisibility(shape.id)}>{shape.visible ? '👁' : '🙈'}</button>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
