import { useEditorStore } from '../store/editor-store';

const operations = ['union', 'subtract', 'intersect', 'xor'] as const;

export function BooleanPanel() {
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const shapes = useEditorStore((state) => state.shapes);
  const applyBoolean = useEditorStore((state) => state.applyBoolean);
  const canBoolean =
    selectedIds.length >= 2 &&
    !selectedIds.some((id) => shapes[id]?.kind === 'text');

  return (
    <section className="panel-section">
      <h3>Boolean</h3>
      <div className="button-grid">
        {operations.map((operation) => (
          <button key={operation} onClick={() => applyBoolean(operation)} disabled={!canBoolean}>
            {operation.charAt(0).toUpperCase() + operation.slice(1)}
          </button>
        ))}
      </div>
    </section>
  );
}
