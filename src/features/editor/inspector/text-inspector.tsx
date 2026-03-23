import type { TextShape } from '../model/shape-types';
import { useEditorStore } from '../store/editor-store';

export function TextInspector({ shape }: { shape?: TextShape }) {
  const updateText = useEditorStore((state) => state.updateText);

  if (!shape) {
    return null;
  }

  return (
    <section className="panel-section">
      <h3>Text</h3>
      <div className="inspector-grid">
        <div>
          <dt>Content</dt>
          <dd>
            <input value={shape.content} onChange={(event) => updateText(shape.id, { content: event.target.value })} />
          </dd>
        </div>
        <div>
          <dt>Size</dt>
          <dd>
            <input
              type="number"
              value={shape.fontSize}
              onChange={(event) => updateText(shape.id, { fontSize: Number(event.target.value) || shape.fontSize })}
            />
          </dd>
        </div>
        <div>
          <dt>Family</dt>
          <dd>
            <input value={shape.fontFamily} onChange={(event) => updateText(shape.id, { fontFamily: event.target.value })} />
          </dd>
        </div>
        <div>
          <dt>Weight</dt>
          <dd>
            <input
              type="number"
              value={shape.fontWeight}
              onChange={(event) => updateText(shape.id, { fontWeight: Number(event.target.value) || shape.fontWeight })}
            />
          </dd>
        </div>
        <div>
          <dt>Align</dt>
          <dd>
            <select value={shape.textAlign} onChange={(event) => updateText(shape.id, { textAlign: event.target.value as TextShape['textAlign'] })}>
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </dd>
        </div>
        <div>
          <dt>Color</dt>
          <dd>
            <input type="color" value={shape.fill} onChange={(event) => updateText(shape.id, { fill: event.target.value })} />
          </dd>
        </div>
      </div>
    </section>
  );
}
