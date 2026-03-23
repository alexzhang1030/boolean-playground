import { SelectionInspector } from '../inspector/selection-inspector';
import { BooleanPanel } from '../inspector/boolean-panel';
import { PenInspector } from '../inspector/pen-inspector';
import { ResultInspector } from '../inspector/result-inspector';
import { TextInspector } from '../inspector/text-inspector';
import { useEditorStore } from '../store/editor-store';

export function RightPanel() {
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const shapes = useEditorStore((state) => state.shapes);
  const selectedShape = selectedIds.length ? shapes[selectedIds[selectedIds.length - 1]] : undefined;

  return (
    <aside className="panel right-panel">
      <SelectionInspector shape={selectedShape} />
      <BooleanPanel />
      <TextInspector shape={selectedShape?.kind === 'text' ? selectedShape : undefined} />
      <PenInspector shape={selectedShape?.kind === 'pen-path' ? selectedShape : undefined} />
      <ResultInspector shape={selectedShape?.kind === 'path' ? selectedShape : undefined} />
    </aside>
  );
}
