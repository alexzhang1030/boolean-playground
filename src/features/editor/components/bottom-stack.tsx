import { useEditorStore } from '../store/editor-store';

export function BottomStack() {
  const operations = useEditorStore((state) => state.operationStack);

  return (
    <section className="bottom-stack">
      <h2>Operation Stack</h2>
      <ol>
        {operations.map((operation) => (
          <li key={operation.id}>
            {operation.type === 'create-rect'
              ? `${operation.outputId} created`
              : `${operation.type}(${operation.inputIds.join(', ')}) → ${operation.outputId}`}
          </li>
        ))}
      </ol>
    </section>
  );
}
