# Text Objects Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add real point-text objects to the canvas with inline + inspector editing, normal selection/movement behavior, and explicit exclusion from boolean operations.

**Architecture:** Introduce a dedicated `text` shape type rendered as SVG `<text>`, with a temporary HTML overlay used only during inline editing. Keep text entirely out of the geometry/boolean pipeline, but make it a first-class object in the store, object list, selection model, and undo/redo history.

**Tech Stack:** React 19, TypeScript, Vite, Zustand, SVG, Vitest, Bun

---

## File structure and responsibilities

### Existing files to modify
- `src/features/editor/model/shape-types.ts`
  - add `TextShape` and extend `ToolMode`
- `src/features/editor/model/shape-factories.ts`
  - add `createTextShape()` and text naming rules
- `src/features/editor/model/operation-types.ts`
  - add `create-text` operation type
- `src/features/editor/store/editor-store.ts`
  - create/update/delete/move text objects and gate booleans when text is selected
- `src/features/editor/store/editor-store.test.ts`
  - store-level tests for text creation, editing, deletion, movement, and boolean disabling
- `src/features/editor/components/top-toolbar.tsx`
  - add Text tool button and text-aware boolean disable logic
- `src/features/editor/components/right-panel.tsx`
  - show text-specific inspector when selected shape is text
- `src/features/editor/inspector/selection-inspector.tsx`
  - present text fields safely in the generic inspector
- `src/features/editor/components/left-panel.tsx`
  - no behavior change expected, but text object naming/selection should work here
- `src/features/editor/canvas/svg-canvas.tsx`
  - add text creation flow, selection, drag, double-click-to-edit, and overlay positioning
- `src/features/editor/components/workspace.test.tsx`
  - end-to-end tests for text creation/editing/movement/boolean gating
- `src/app/app.css`
  - styles for text selection visuals and inline editor overlay
- `journey/design.md`
  - sync the canonical project snapshot once implementation lands
- `journey/logs/2026-03-21-boolean-playground.md`
  - record execution notes and decisions

### New files to create
- `src/features/editor/canvas/text-layer.tsx`
  - committed SVG text rendering and selection visuals
- `src/features/editor/canvas/text-editor-overlay.tsx`
  - positioned HTML editor used during inline editing
- `src/features/editor/inspector/text-inspector.tsx`
  - text-specific inspector controls
- `src/features/editor/utils/text-measure.ts`
  - minimal helper for estimating or reading text bounds when needed for overlay placement/tests

## Recommended task order
1. Extend the shape model and store for text primitives
2. Add toolbar/object-list/inspector awareness for text
3. Render committed SVG text objects
4. Add click-to-place + immediate inline editing
5. Add re-editing, empty-delete behavior, and undo/redo coverage
6. Add boolean gating for selections involving text
7. Final verification and journey sync

---

### Task 1: Add the text shape model and store primitives

**Files:**
- Modify: `src/features/editor/model/shape-types.ts`
- Modify: `src/features/editor/model/shape-factories.ts`
- Modify: `src/features/editor/model/operation-types.ts`
- Modify: `src/features/editor/store/editor-store.ts`
- Modify: `src/features/editor/store/editor-store.test.ts`

- [ ] **Step 1: Write the failing store test for text creation**

Add to `src/features/editor/store/editor-store.test.ts`:

```ts
it('creates a text object with default styling', () => {
  const store = createEditorStore();
  const id = store.getState().createText({ x: 120, y: 160, content: 'Hello' });

  const shape = store.getState().shapes[id];
  expect(shape.kind).toBe('text');
  expect(shape.content).toBe('Hello');
  expect(shape.fontSize).toBeGreaterThan(0);
});
```

- [ ] **Step 2: Run the targeted store test to verify it fails**

Run: `bun run test -- --run src/features/editor/store/editor-store.test.ts`
Expected: FAIL because `createText` and `TextShape` do not exist yet

- [ ] **Step 3: Extend the shape model with `TextShape`**

Update `src/features/editor/model/shape-types.ts`:

```ts
export type ToolMode = 'select' | 'rect' | 'pen' | 'text' | 'pan';

export type TextAlign = 'left' | 'center' | 'right';

export type TextShape = BaseShape & {
  kind: 'text';
  x: number;
  y: number;
  content: string;
  fontSize: number;
  fontFamily: string;
  fontWeight: number;
  textAlign: TextAlign;
};

export type Shape = RectShape | PenPathShape | PathShape | TextShape;
```

- [ ] **Step 4: Add `createTextShape()` and naming rules**

Update `src/features/editor/model/shape-factories.ts`:

```ts
export function createTextShape(args: {
  x: number;
  y: number;
  content: string;
  shapes?: Shape[];
}): TextShape {
  return {
    id: createId('shape'),
    kind: 'text',
    name: getNextTextName(args.shapes ?? []),
    visible: true,
    locked: false,
    fill: '#f3f4f6',
    stroke: 'transparent',
    x: args.x,
    y: args.y,
    content: args.content,
    fontSize: 24,
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
    fontWeight: 500,
    textAlign: 'left',
  };
}
```

Add `Text N` counting that does not collide with `Rect N` or `Shape N`.

- [ ] **Step 5: Add `create-text` to operation types**

Update `src/features/editor/model/operation-types.ts` so operation stack/history can record text creation.

- [ ] **Step 6: Add the minimum store API for text**

Update `EditorState` in `src/features/editor/store/editor-store.ts`:

```ts
createText: (input: { x: number; y: number; content: string }) => string;
updateText: (id: string, patch: Partial<Pick<TextShape, 'content' | 'fontSize' | 'fontFamily' | 'fontWeight' | 'textAlign' | 'fill'>>) => void;
deleteShape: (id: string) => void;
```

Implement the smallest working versions first.

- [ ] **Step 7: Run the targeted store test to verify it passes**

Run: `bun run test -- --run src/features/editor/store/editor-store.test.ts`
Expected: PASS for text creation

- [ ] **Step 8: Commit the text model primitives**

```bash
git add src/features/editor/model/shape-types.ts \
  src/features/editor/model/shape-factories.ts \
  src/features/editor/model/operation-types.ts \
  src/features/editor/store/editor-store.ts \
  src/features/editor/store/editor-store.test.ts
git commit -m "feat: add text shape model"
```

---

### Task 2: Make the toolbar and inspectors text-aware

**Files:**
- Modify: `src/features/editor/components/top-toolbar.tsx`
- Modify: `src/features/editor/components/right-panel.tsx`
- Modify: `src/features/editor/inspector/selection-inspector.tsx`
- Create: `src/features/editor/inspector/text-inspector.tsx`
- Modify: `src/features/editor/components/workspace.test.tsx`

- [ ] **Step 1: Write the failing workspace test for the Text tool button**

Add:

```ts
it('shows the text tool in the toolbar', () => {
  render(<App />);
  expect(screen.getByRole('button', { name: /^text$/i })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the workspace test to verify it fails**

Run: `bun run test -- --run src/features/editor/components/workspace.test.tsx`
Expected: FAIL because the Text button does not exist yet

- [ ] **Step 3: Add the Text tool to the toolbar**

Update `src/features/editor/components/top-toolbar.tsx`:

```ts
const tools = ['select', 'rect', 'pen', 'text', 'pan'] as const;
```

- [ ] **Step 4: Add a dedicated `TextInspector`**

Create `src/features/editor/inspector/text-inspector.tsx` with minimal controlled inputs for:
- content
- font size
- font family
- weight
- alignment
- color

- [ ] **Step 5: Render `TextInspector` in the right panel**

Update `src/features/editor/components/right-panel.tsx` so it shows `TextInspector` when the selected shape is `text`.

- [ ] **Step 6: Make `SelectionInspector` safe for text**

Update `src/features/editor/inspector/selection-inspector.tsx` so `text` does not fall through geometry-specific branches.

- [ ] **Step 7: Run the workspace test to verify it passes**

Run: `bun run test -- --run src/features/editor/components/workspace.test.tsx`
Expected: PASS for toolbar visibility

- [ ] **Step 8: Commit the text-aware UI surfaces**

```bash
git add src/features/editor/components/top-toolbar.tsx \
  src/features/editor/components/right-panel.tsx \
  src/features/editor/inspector/selection-inspector.tsx \
  src/features/editor/inspector/text-inspector.tsx \
  src/features/editor/components/workspace.test.tsx
git commit -m "feat: add text inspector controls"
```

---

### Task 3: Render committed text objects on the SVG canvas

**Files:**
- Create: `src/features/editor/canvas/text-layer.tsx`
- Modify: `src/features/editor/canvas/svg-canvas.tsx`
- Modify: `src/app/app.css`
- Modify: `src/features/editor/components/workspace.test.tsx`

- [ ] **Step 1: Write the failing workspace test for committed text rendering**

Add:

```ts
it('renders committed text objects on the canvas', () => {
  const store = createEditorStore();
  store.getState().createText({ x: 100, y: 120, content: 'Hello' });
  render(<App />);
  expect(screen.getByTestId('text-shape')).toBeInTheDocument();
});
```

If direct store seeding is awkward at the App level, create through UI in a later task and keep this step focused on layer existence.

- [ ] **Step 2: Run the workspace test to verify it fails**

Run: `bun run test -- --run src/features/editor/components/workspace.test.tsx`
Expected: FAIL because no text layer exists yet

- [ ] **Step 3: Implement `TextLayer`**

Create `src/features/editor/canvas/text-layer.tsx`:

```tsx
type TextLayerProps = {
  texts: TextShape[];
  selectedIds: string[];
  onShapeMouseDown: (event: React.MouseEvent<SVGTextElement>, id: string) => void;
  onShapeClick: (event: React.MouseEvent<SVGTextElement>, id: string) => void;
  onShapeDoubleClick: (event: React.MouseEvent<SVGTextElement>, id: string) => void;
};
```

Render SVG `<text>` using:
- `x`, `y`
- `fontSize`, `fontFamily`, `fontWeight`
- `fill`
- `textAnchor` derived from `textAlign`

- [ ] **Step 4: Wire text rendering into `svg-canvas.tsx`**

Add filtering for `shape.kind === 'text'` and mount the `TextLayer` alongside the existing shape layers.

- [ ] **Step 5: Add minimal text selection styling**

Use fill/stroke/class styling to make selected text visibly active without inventing a complex bounding-box UI yet.

- [ ] **Step 6: Run the workspace test to verify it passes**

Run: `bun run test -- --run src/features/editor/components/workspace.test.tsx`
Expected: PASS

- [ ] **Step 7: Commit text rendering**

```bash
git add src/features/editor/canvas/text-layer.tsx \
  src/features/editor/canvas/svg-canvas.tsx \
  src/app/app.css \
  src/features/editor/components/workspace.test.tsx
git commit -m "feat: render text objects on canvas"
```

---

### Task 4: Add click-to-place creation and immediate inline editing

**Files:**
- Create: `src/features/editor/canvas/text-editor-overlay.tsx`
- Create: `src/features/editor/utils/text-measure.ts`
- Modify: `src/features/editor/canvas/svg-canvas.tsx`
- Modify: `src/features/editor/components/workspace.test.tsx`
- Modify: `src/features/editor/store/editor-store.ts`

- [ ] **Step 1: Write failing interaction tests for text creation/editing**

Add workspace tests for:
- clicking Text tool
- clicking canvas creates a text object
- inline editor appears immediately
- typing and committing creates visible SVG text

Example:

```ts
it('creates a text object and enters edit mode immediately', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: /^text$/i }));
  fireEvent.mouseDown(screen.getByTestId('svg-canvas'), { clientX: 300, clientY: 200 });
  fireEvent.mouseUp(screen.getByTestId('svg-canvas'), { clientX: 300, clientY: 200 });
  expect(screen.getByRole('textbox')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the workspace test to verify it fails**

Run: `bun run test -- --run src/features/editor/components/workspace.test.tsx`
Expected: FAIL because text mode creation/edit overlay does not exist yet

- [ ] **Step 3: Add canvas-local editing state**

In `src/features/editor/canvas/svg-canvas.tsx`, track:
- active inline editing text id
- current draft text content
- overlay position

Prefer canvas-local edit state over polluting the global store unless shared access becomes necessary.

- [ ] **Step 4: Implement `TextEditorOverlay`**

Create `src/features/editor/canvas/text-editor-overlay.tsx` using a positioned HTML input/textarea that overlays the canvas.

Required behaviors:
- controlled value
- auto-focus on mount
- commit on Enter / Escape / blur
- stop propagation so canvas gestures do not fire while editing

- [ ] **Step 5: Wire click-to-place text creation**

In text mode:
- canvas click creates a new empty text object at the click position
- immediately start inline editing on it
- initial content may be `''`

- [ ] **Step 6: Commit typed content back into the store**

Use `updateText()` on commit. If committed content is empty, delete the object.

- [ ] **Step 7: Run the workspace test to verify it passes**

Run: `bun run test -- --run src/features/editor/components/workspace.test.tsx`
Expected: PASS

- [ ] **Step 8: Commit text creation and inline editing**

```bash
git add src/features/editor/canvas/text-editor-overlay.tsx \
  src/features/editor/utils/text-measure.ts \
  src/features/editor/canvas/svg-canvas.tsx \
  src/features/editor/store/editor-store.ts \
  src/features/editor/components/workspace.test.tsx
git commit -m "feat: add inline text creation workflow"
```

---

### Task 5: Add double-click re-editing, empty-delete behavior, and drag support

**Files:**
- Modify: `src/features/editor/canvas/text-layer.tsx`
- Modify: `src/features/editor/canvas/svg-canvas.tsx`
- Modify: `src/features/editor/store/editor-store.test.ts`
- Modify: `src/features/editor/components/workspace.test.tsx`

- [ ] **Step 1: Write failing tests for re-edit/delete/move**

Add tests for:
- double-click existing text enters edit mode
- committing empty text deletes the object
- text objects drag like other objects
- undo/redo works for text creation and movement

- [ ] **Step 2: Run the targeted tests to verify they fail**

Run: `bun run test -- --run src/features/editor/store/editor-store.test.ts src/features/editor/components/workspace.test.tsx`
Expected: FAIL for re-edit/delete/move cases

- [ ] **Step 3: Add double-click entry into edit mode**

`TextLayer` should expose `onDoubleClick` and `svg-canvas.tsx` should use that to activate the inline editor for the selected text object.

- [ ] **Step 4: Make text objects draggable through the existing gesture system**

Ensure text can use the same `beginDragSelection()` / `moveSelectedBy()` / `endDragSelection()` flow. If `translateShape()` currently excludes text, extend it there.

- [ ] **Step 5: Ensure empty commits delete text objects cleanly**

Delete on commit when `content.trim()` is empty, for both newly created and existing text objects.

- [ ] **Step 6: Run the targeted tests to verify they pass**

Run: `bun run test -- --run src/features/editor/store/editor-store.test.ts src/features/editor/components/workspace.test.tsx`
Expected: PASS

- [ ] **Step 7: Commit re-editing and movement support**

```bash
git add src/features/editor/canvas/text-layer.tsx \
  src/features/editor/canvas/svg-canvas.tsx \
  src/features/editor/store/editor-store.test.ts \
  src/features/editor/components/workspace.test.tsx
git commit -m "feat: support editing and moving text objects"
```

---

### Task 6: Wire inspector-driven text editing and undo coverage

**Files:**
- Modify: `src/features/editor/inspector/text-inspector.tsx`
- Modify: `src/features/editor/store/editor-store.ts`
- Modify: `src/features/editor/store/editor-store.test.ts`
- Modify: `src/features/editor/components/workspace.test.tsx`

- [ ] **Step 1: Write failing tests for inspector updates**

Add tests for:
- changing font size updates rendered text
- changing alignment updates text anchor semantics
- changing content in inspector updates object content
- undo restores previous text style/content

- [ ] **Step 2: Run the targeted tests to verify they fail**

Run: `bun run test -- --run src/features/editor/store/editor-store.test.ts src/features/editor/components/workspace.test.tsx`
Expected: FAIL because inspector wiring is incomplete

- [ ] **Step 3: Implement controlled inspector fields**

`TextInspector` should read the selected text shape and dispatch `updateText()` patches for each editable field.

- [ ] **Step 4: Ensure updates are history-backed**

Text style/content changes coming from the inspector must push history snapshots like other persisted edits, but do not record history on every keystroke if the input is intended to behave as a form field. Prefer commit-on-blur/Enter semantics where practical.

- [ ] **Step 5: Run the targeted tests to verify they pass**

Run: `bun run test -- --run src/features/editor/store/editor-store.test.ts src/features/editor/components/workspace.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit the inspector-editing pass**

```bash
git add src/features/editor/inspector/text-inspector.tsx \
  src/features/editor/store/editor-store.ts \
  src/features/editor/store/editor-store.test.ts \
  src/features/editor/components/workspace.test.tsx
git commit -m "feat: add inspector editing for text objects"
```

---

### Task 7: Disable boolean actions when text is selected

**Files:**
- Modify: `src/features/editor/components/top-toolbar.tsx`
- Modify: `src/features/editor/inspector/boolean-panel.tsx`
- Modify: `src/features/editor/store/editor-store.ts` (only if a selector/helper is useful)
- Modify: `src/features/editor/components/workspace.test.tsx`

- [ ] **Step 1: Write the failing regression test for boolean gating**

Add:

```ts
it('disables booleans when text is part of the selection', () => {
  render(<App />);
  // create text
  // select text + rectangle
  expect(screen.getAllByRole('button', { name: /^union$/i })[0]).toBeDisabled();
});
```

- [ ] **Step 2: Run the workspace test to verify it fails**

Run: `bun run test -- --run src/features/editor/components/workspace.test.tsx`
Expected: FAIL because current gating only checks selected count

- [ ] **Step 3: Introduce text-aware boolean eligibility**

Replace `selectedIds.length >= 2` logic with a helper that requires:
- selection length >= 2
- every selected shape is boolean-capable (`rect | pen-path | path`)

Use the same rule anywhere booleans are exposed.

- [ ] **Step 4: Run the workspace test to verify it passes**

Run: `bun run test -- --run src/features/editor/components/workspace.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit boolean gating for text**

```bash
git add src/features/editor/components/top-toolbar.tsx \
  src/features/editor/inspector/boolean-panel.tsx \
  src/features/editor/store/editor-store.ts \
  src/features/editor/components/workspace.test.tsx
git commit -m "feat: disable booleans for text selections"
```

---

### Task 8: Final verification and journey sync

**Files:**
- Modify: `journey/design.md`
- Modify: `journey/logs/2026-03-21-boolean-playground.md`

- [ ] **Step 1: Update project memory**

Record:
- text object architecture
- inline editor behavior
- deletion-on-empty behavior
- boolean exclusion semantics

- [ ] **Step 2: Run the full test suite**

Run: `bun run test -- --run`
Expected: PASS

- [ ] **Step 3: Run the production build**

Run: `bun run build`
Expected: PASS

- [ ] **Step 4: Manual smoke-check**

Run: `bun run dev`
Verify in browser:
- click-to-place text works
- inline edit works on create and double-click
- inspector edits work
- empty text deletes itself
- text drags correctly
- boolean buttons disable when text is selected
- undo/redo still works via platform shortcut

- [ ] **Step 5: Commit journey sync**

```bash
git add journey/design.md journey/logs/2026-03-21-boolean-playground.md
git commit -m "docs: update journey for text objects"
```

- [ ] **Step 6: Run final verification before claiming completion**

Run fresh:
- `bun run test -- --run`
- `bun run build`

Expected: PASS / PASS

---

## Notes for the implementing agent
- Keep text entirely outside `shapeToPolygonPaths()` and boolean conversion.
- Prefer a temporary HTML editing overlay rather than trying to directly edit SVG text.
- Do not add paragraph text, wrapping, rotation, or text-to-outline conversion in v1.
- Keep `textAlign` semantics tied to the point-text anchor:
  - left = start
  - center = center
  - right = end
- If a text edit is committed empty, delete the object rather than leaving empty placeholders on canvas.
