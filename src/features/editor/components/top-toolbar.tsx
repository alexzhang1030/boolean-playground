import { useEditorStore } from '../store/editor-store';

const viewModes = ['all'] as const;
const tools = ['select', 'rect', 'pen', 'text', 'pan'] as const;
const operations = ['union', 'subtract', 'intersect', 'xor'] as const;

export function TopToolbar() {
  const tool = useEditorStore((state) => state.tool);
  const setTool = useEditorStore((state) => state.setTool);
  const viewMode = useEditorStore((state) => state.viewMode);
  const setViewMode = useEditorStore((state) => state.setViewMode);
  const applyBoolean = useEditorStore((state) => state.applyBoolean);
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const shapes = useEditorStore((state) => state.shapes);
  const canBoolean =
    selectedIds.length >= 2 &&
    !selectedIds.some((id) => shapes[id]?.kind === 'text');
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);
  const reset = useEditorStore((state) => state.reset);

  return (
    <header className="toolbar">
      <div className="toolbar-group">
        {tools.map((item) => (
          <button key={item} className={tool === item ? 'active' : ''} onClick={() => setTool(item)}>
            {item === 'rect' ? 'Rectangle' : item.charAt(0).toUpperCase() + item.slice(1)}
          </button>
        ))}
      </div>
      <div className="toolbar-group">
        {operations.map((item) => (
          <button key={item} disabled={!canBoolean} onClick={() => applyBoolean(item)}>
            {item.charAt(0).toUpperCase() + item.slice(1)}
          </button>
        ))}
      </div>
      <div className="toolbar-group">
        <button onClick={undo}>Undo</button>
        <button onClick={redo}>Redo</button>
        <button onClick={reset}>Reset</button>
      </div>
      <div className="toolbar-group toolbar-group--right">
        {viewModes.map((item) => (
          <button key={item} className={viewMode === item ? 'active' : ''} onClick={() => setViewMode(item)}>
            All
          </button>
        ))}
      </div>
    </header>
  );
}
