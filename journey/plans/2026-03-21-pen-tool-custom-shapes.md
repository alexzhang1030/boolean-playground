# Pen Tool Custom Shapes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Figma-style closed pen tool with editable control points, selected-shape dimensions, and destructive boolean support alongside rectangles.

**Architecture:** Introduce a new authored `pen-path` shape type that stores anchors and Bézier handles, render it as smooth SVG, and flatten it deterministically into polygon paths for metrics and boolean operations. Keep the existing destructive boolean pipeline and generic `path` result model, but add the missing ability to translate generic path shapes so boolean results remain normal movable objects.

**Tech Stack:** React 19, TypeScript, Vite, Zustand, SVG, Vitest, polygon-clipping, Bun

---

## File structure and responsibilities

### Existing files to modify
- `src/features/editor/model/geometry-types.ts`
  - add authored-curve point/anchor/handle types
- `src/features/editor/model/shape-types.ts`
  - add `pen-path` shape type and extend `ToolMode`
- `src/features/editor/model/shape-factories.ts`
  - add `createPenPathShape()` and naming rules for authored shapes
- `src/features/editor/store/editor-store.ts`
  - add pen creation/edit actions, shape translation for `path`, and boolean input conversion for `pen-path`
- `src/features/editor/store/editor-store.test.ts`
  - add store-level tests for pen-path creation/boolean/translation/undo
- `src/features/editor/canvas/svg-canvas.tsx`
  - integrate pen tool mode, draft authoring flow, selection/edit gestures, and dimension overlays
- `src/features/editor/components/top-toolbar.tsx`
  - add the Pen tool button
- `src/features/editor/components/right-panel.tsx`
  - show pen metrics when a `pen-path` is selected
- `src/features/editor/components/workspace.test.tsx`
  - add end-to-end interaction tests for pen creation/editing/dimensions
- `src/app/app.css`
  - style pen handles and dimension overlays
- `journey/design.md`
  - keep current architecture summary aligned with implementation details
- `journey/logs/2026-03-21-boolean-playground.md`
  - record plan execution and important debugging notes

### New files to create
- `src/features/editor/geometry/bezier-path.ts`
  - SVG path generation from anchors/handles
- `src/features/editor/geometry/bezier-flatten.ts`
  - deterministic Bézier-to-polygon flattening helpers
- `src/features/editor/geometry/shape-to-paths.ts`
  - shared conversion from `rect | pen-path | path` into polygon paths
- `src/features/editor/geometry/shape-metrics.ts`
  - width/height/area/perimeter derivation for selected shapes
- `src/features/editor/geometry/bezier-path.test.ts`
  - tests for path string generation and closure rules
- `src/features/editor/geometry/bezier-flatten.test.ts`
  - tests for deterministic flattening and degenerate handling
- `src/features/editor/geometry/shape-metrics.test.ts`
  - tests for dimensions/area/perimeter from pen shapes
- `src/features/editor/canvas/pen-layer.tsx`
  - committed pen shape rendering
- `src/features/editor/canvas/pen-edit-layer.tsx`
  - selected anchor/handle rendering and hit targets
- `src/features/editor/canvas/dimension-overlay.tsx`
  - width/height overlay for selected pen shapes
- `src/features/editor/inspector/pen-inspector.tsx`
  - area/perimeter + shape metrics for selected `pen-path`

## Recommended task order
1. Pure geometry and conversion helpers first
2. Shape/model/store primitives second
3. Rendering + inspector presentation third
4. Pen authoring flow fourth
5. Pen editing + grouped undo fifth
6. Boolean integration and mixed-shape regression tests sixth
7. Final verification and docs sync last

---

### Task 1: Add authored-curve geometry types and deterministic flattening helpers

**Files:**
- Create: `src/features/editor/geometry/bezier-path.ts`
- Create: `src/features/editor/geometry/bezier-flatten.ts`
- Create: `src/features/editor/geometry/shape-to-paths.ts`
- Create: `src/features/editor/geometry/bezier-path.test.ts`
- Create: `src/features/editor/geometry/bezier-flatten.test.ts`
- Modify: `src/features/editor/model/geometry-types.ts`

- [ ] **Step 1: Write the failing geometry tests**

```ts
import { describe, expect, it } from 'vitest';
import { anchorsToSvgPath } from './bezier-path';
import { flattenPenContour } from './bezier-flatten';

const anchors = [
  { position: { x: 100, y: 100 }, inHandle: null, outHandle: { x: 140, y: 80 } },
  { position: { x: 220, y: 110 }, inHandle: { x: 180, y: 80 }, outHandle: null },
  { position: { x: 210, y: 220 }, inHandle: null, outHandle: null },
];

describe('anchorsToSvgPath', () => {
  it('creates a closed svg path for a closed contour', () => {
    expect(anchorsToSvgPath(anchors, true)).toMatch(/Z$/);
  });
});

describe('flattenPenContour', () => {
  it('returns deterministic polygon output for the same input', () => {
    expect(flattenPenContour(anchors)).toEqual(flattenPenContour(anchors));
  });
});
```

- [ ] **Step 2: Run the geometry tests to verify they fail**

Run: `bun run test -- --run src/features/editor/geometry/bezier-path.test.ts src/features/editor/geometry/bezier-flatten.test.ts`
Expected: FAIL with missing modules/functions

- [ ] **Step 3: Add authored-curve geometry types**

Update `src/features/editor/model/geometry-types.ts` with small reusable authored-path types:

```ts
export type BezierHandle = Point;

export type PenAnchor = {
  position: Point;
  inHandle: BezierHandle | null;
  outHandle: BezierHandle | null;
};
```

- [ ] **Step 4: Implement minimal SVG path serialization**

Create `src/features/editor/geometry/bezier-path.ts` with a small helper API:

```ts
import type { PenAnchor } from '../model/geometry-types';

export function anchorsToSvgPath(anchors: PenAnchor[], closed: boolean) {
  if (anchors.length === 0) return '';
  // Move to first anchor, emit cubic segments, close with Z when requested.
}
```

- [ ] **Step 5: Implement deterministic flattening helpers**

Create `src/features/editor/geometry/bezier-flatten.ts`:

```ts
import type { Point, PolygonPath, PenAnchor } from '../model/geometry-types';

export const FLATTEN_TOLERANCE = 4;

export function flattenPenContour(anchors: PenAnchor[]): PolygonPath[] {
  // recursively/sample cubic segments into stable point lists
  // return one closed PolygonPath or [] for degenerate output
}
```

- [ ] **Step 6: Add shared shape-to-polygon conversion helper**

Create `src/features/editor/geometry/shape-to-paths.ts` with one shared conversion function used by store, metrics, and inspectors:

```ts
import { rectToPolygonPath } from './rect-to-polygon';
import { flattenPenContour } from './bezier-flatten';
import type { Shape } from '../model/shape-types';

export function shapeToPolygonPaths(shape: Shape) {
  if (shape.kind === 'rect') return [rectToPolygonPath(shape)];
  if (shape.kind === 'pen-path') return flattenPenContour(shape.anchors);
  return shape.paths;
}
```

- [ ] **Step 7: Run the geometry tests to verify they pass**

Run: `bun run test -- --run src/features/editor/geometry/bezier-path.test.ts src/features/editor/geometry/bezier-flatten.test.ts`
Expected: PASS

- [ ] **Step 8: Commit the geometry foundation**

```bash
git add src/features/editor/model/geometry-types.ts \
  src/features/editor/geometry/bezier-path.ts \
  src/features/editor/geometry/bezier-flatten.ts \
  src/features/editor/geometry/shape-to-paths.ts \
  src/features/editor/geometry/bezier-path.test.ts \
  src/features/editor/geometry/bezier-flatten.test.ts
git commit -m "feat: add pen path geometry helpers"
```

---

### Task 2: Extend shape types and factories for authored pen paths

**Files:**
- Modify: `src/features/editor/model/shape-types.ts`
- Modify: `src/features/editor/model/shape-factories.ts`
- Test: `src/features/editor/store/editor-store.test.ts`

- [ ] **Step 1: Write the failing store test for pen shape creation metadata**

Add a new test to `src/features/editor/store/editor-store.test.ts`:

```ts
it('creates a closed pen-authored shape', () => {
  const store = createEditorStore();
  const id = store.getState().createPenPath({ anchors: sampleAnchors, closed: true });
  const shape = store.getState().shapes[id];
  expect(shape.kind).toBe('pen-path');
  expect(shape.name).toMatch(/shape/i);
});
```

- [ ] **Step 2: Run the targeted store test to verify it fails**

Run: `bun run test -- --run src/features/editor/store/editor-store.test.ts`
Expected: FAIL because `createPenPath` and `pen-path` do not exist yet

- [ ] **Step 3: Extend tool and shape unions**

Update `src/features/editor/model/shape-types.ts`:

```ts
export type ToolMode = 'select' | 'rect' | 'pen' | 'pan';

export type PenPathShape = BaseShape & {
  kind: 'pen-path';
  anchors: PenAnchor[];
  closed: true;
};

export type Shape = RectShape | PenPathShape | PathShape;
```

- [ ] **Step 4: Add a `createPenPathShape()` factory**

Update `src/features/editor/model/shape-factories.ts`:

```ts
export function createPenPathShape(args: { anchors: PenAnchor[]; shapes?: Shape[] }): PenPathShape {
  return {
    id: createId('shape'),
    kind: 'pen-path',
    name: getNextName(args.shapes ?? [], 'path'),
    visible: true,
    locked: false,
    fill: SOURCE_FILL,
    stroke: SOURCE_STROKE,
    anchors: args.anchors,
    closed: true,
  };
}
```

Also update `getNextName()` so authored pen shapes and generic path results get predictable names without colliding with rectangle counts.

- [ ] **Step 5: Add the minimum store signature needed for the new shape**

Update `EditorState` in `src/features/editor/store/editor-store.ts` with a stubbed `createPenPath()` signature that compiles, even if behavior is minimal at this stage.

- [ ] **Step 6: Run the store test to verify it passes**

Run: `bun run test -- --run src/features/editor/store/editor-store.test.ts`
Expected: PASS for the new creation metadata test

- [ ] **Step 7: Commit the shape-model changes**

```bash
git add src/features/editor/model/shape-types.ts \
  src/features/editor/model/shape-factories.ts \
  src/features/editor/store/editor-store.test.ts \
  src/features/editor/store/editor-store.ts
git commit -m "feat: add pen path shape model"
```

---

### Task 3: Add shared metrics helpers and pen inspector support

**Files:**
- Create: `src/features/editor/geometry/shape-metrics.ts`
- Create: `src/features/editor/geometry/shape-metrics.test.ts`
- Create: `src/features/editor/inspector/pen-inspector.tsx`
- Modify: `src/features/editor/components/right-panel.tsx`
- Test: `src/features/editor/components/workspace.test.tsx`

- [ ] **Step 1: Write failing metrics tests**

Create `src/features/editor/geometry/shape-metrics.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { getShapeMetrics } from './shape-metrics';

it('derives width height area and perimeter for a pen path', () => {
  const metrics = getShapeMetrics(samplePenShape);
  expect(metrics.bounds.width).toBeGreaterThan(0);
  expect(metrics.area).toBeGreaterThan(0);
  expect(metrics.perimeter).toBeGreaterThan(0);
});
```

- [ ] **Step 2: Run the metrics test to verify it fails**

Run: `bun run test -- --run src/features/editor/geometry/shape-metrics.test.ts`
Expected: FAIL with missing helper/module

- [ ] **Step 3: Implement shared metrics derivation**

Create `src/features/editor/geometry/shape-metrics.ts`:

```ts
import { getPathsArea } from './area';
import { getPathsBounds } from './bounds';
import { shapeToPolygonPaths } from './shape-to-paths';

export function getShapeMetrics(shape: Shape) {
  const paths = shapeToPolygonPaths(shape);
  const bounds = getPathsBounds(paths);
  const area = getPathsArea(paths);
  const perimeter = paths.flatMap(/* points */).reduce(/* edge length */);
  return { bounds, area, perimeter, paths };
}
```

- [ ] **Step 4: Add a dedicated pen inspector**

Create `src/features/editor/inspector/pen-inspector.tsx`:

```tsx
export function PenInspector({ shape }: { shape?: PenPathShape }) {
  if (!shape) return null;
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
```

- [ ] **Step 5: Render the pen inspector in the right panel**

Update `src/features/editor/components/right-panel.tsx` so it shows `PenInspector` for `pen-path` and keeps the current `Path Info` block for generic `path` results.

- [ ] **Step 6: Add a failing-to-passing workspace assertion for pen metrics**

Update `src/features/editor/components/workspace.test.tsx` with a future-facing assertion that a selected pen shape shows `Area` and `Perimeter` in the right panel. It can stay skipped (`it.skip`) until Task 5 wires the UI end to end.

- [ ] **Step 7: Run the metrics test to verify it passes**

Run: `bun run test -- --run src/features/editor/geometry/shape-metrics.test.ts`
Expected: PASS

- [ ] **Step 8: Commit the metrics/inspector groundwork**

```bash
git add src/features/editor/geometry/shape-metrics.ts \
  src/features/editor/geometry/shape-metrics.test.ts \
  src/features/editor/inspector/pen-inspector.tsx \
  src/features/editor/components/right-panel.tsx \
  src/features/editor/components/workspace.test.tsx
git commit -m "feat: add pen shape metrics inspector"
```

---

### Task 4: Extend store for pen creation, translation, and boolean input conversion

**Files:**
- Modify: `src/features/editor/store/editor-store.ts`
- Modify: `src/features/editor/store/editor-store.test.ts`
- Modify: `src/features/editor/store/history.ts`
- Modify: `src/features/editor/model/operation-types.ts` (if operation typing needs new create action)

- [ ] **Step 1: Write failing store tests for path translation and pen boolean input**

Add tests to `src/features/editor/store/editor-store.test.ts`:

```ts
it('moves generic path shapes by translation', () => {
  const store = createEditorStore();
  const pathId = store.getState().createPenPath({ anchors: sampleAnchors, closed: true });
  store.getState().selectShape(pathId);
  store.getState().beginDragSelection();
  store.getState().moveSelectedBy(20, 10);
  store.getState().endDragSelection();
  expect(store.getState().shapes[pathId].kind).toBe('pen-path');
});

it('uses pen-path geometry in destructive booleans', () => {
  // rect + pen-path -> one generic path result
});
```

- [ ] **Step 2: Run the targeted store test to verify it fails**

Run: `bun run test -- --run src/features/editor/store/editor-store.test.ts`
Expected: FAIL for movement/boolean cases

- [ ] **Step 3: Replace the store-local `collectShapePaths()` with the shared helper**

Update `src/features/editor/store/editor-store.ts` to import `shapeToPolygonPaths` from `src/features/editor/geometry/shape-to-paths.ts` and delete the now-duplicated local converter.

- [ ] **Step 4: Add `createPenPath()` to the store**

Implementation sketch:

```ts
createPenPath: ({ anchors }) => {
  const state = get() as EditorState;
  const shape = createPenPathShape({ anchors, shapes: orderedShapes(state) });
  const operation = createOperationRecord('create-pen', [], shape.id);
  set({
    shapes: { ...state.shapes, [shape.id]: shape },
    shapeOrder: [...state.shapeOrder, shape.id],
    selectedIds: [shape.id],
    operationStack: [...state.operationStack, operation],
    historyPast: pushHistory(state),
    historyFuture: [],
  });
  return shape.id;
}
```

- [ ] **Step 5: Generalize translation so it works for `rect`, `pen-path`, and `path`**

Update `moveSelectedBy()` so:
- rectangles update `x/y`
- pen paths translate anchor positions and handles
- generic paths translate every polygon point

- [ ] **Step 6: Make history snapshots carry the new shape type and create action**

If `operation-types.ts` or history typing blocks `create-pen`, extend them now instead of working around the compiler later.

- [ ] **Step 7: Run the store tests to verify they pass**

Run: `bun run test -- --run src/features/editor/store/editor-store.test.ts`
Expected: PASS

- [ ] **Step 8: Commit the store integration**

```bash
git add src/features/editor/store/editor-store.ts \
  src/features/editor/store/editor-store.test.ts \
  src/features/editor/store/history.ts \
  src/features/editor/model/operation-types.ts
git commit -m "feat: support pen shapes in editor store"
```

---

### Task 5: Add pen rendering, toolbar entry, and selected dimension overlays

**Files:**
- Create: `src/features/editor/canvas/pen-layer.tsx`
- Create: `src/features/editor/canvas/pen-edit-layer.tsx`
- Create: `src/features/editor/canvas/dimension-overlay.tsx`
- Modify: `src/features/editor/canvas/svg-canvas.tsx`
- Modify: `src/features/editor/components/top-toolbar.tsx`
- Modify: `src/app/app.css`
- Test: `src/features/editor/components/workspace.test.tsx`

- [ ] **Step 1: Write the failing workspace test for Pen tool visibility**

Add a test like:

```ts
it('shows the pen tool in the top toolbar', () => {
  render(<App />);
  expect(screen.getByRole('button', { name: /^pen$/i })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the workspace test to verify it fails**

Run: `bun run test -- --run src/features/editor/components/workspace.test.tsx`
Expected: FAIL because the Pen button and layers do not exist yet

- [ ] **Step 3: Add the Pen button to the toolbar**

Update `src/features/editor/components/top-toolbar.tsx`:

```ts
const tools = ['select', 'rect', 'pen', 'pan'] as const;
```

and render `Pen` with a capitalized label.

- [ ] **Step 4: Implement committed pen rendering and edit layers**

Create:
- `src/features/editor/canvas/pen-layer.tsx` for smooth authored path rendering
- `src/features/editor/canvas/pen-edit-layer.tsx` for selected anchor/handle affordances

Both should stay focused and not own global canvas state.

- [ ] **Step 5: Implement selected dimension overlays**

Create `src/features/editor/canvas/dimension-overlay.tsx` with a narrow API:

```tsx
export function DimensionOverlay({ shape }: { shape?: PenPathShape }) {
  if (!shape) return null;
  // render top width and right height labels from getShapeMetrics()
}
```

- [ ] **Step 6: Wire the new layers into `svg-canvas.tsx` without adding pen authoring yet**

At this stage, render committed pen shapes and selected overlays only; creation/edit gestures arrive in the next tasks.

- [ ] **Step 7: Run the workspace test to verify it passes**

Run: `bun run test -- --run src/features/editor/components/workspace.test.tsx`
Expected: PASS for Pen button / selected overlay rendering assertions

- [ ] **Step 8: Commit the rendering layer work**

```bash
git add src/features/editor/canvas/pen-layer.tsx \
  src/features/editor/canvas/pen-edit-layer.tsx \
  src/features/editor/canvas/dimension-overlay.tsx \
  src/features/editor/canvas/svg-canvas.tsx \
  src/features/editor/components/top-toolbar.tsx \
  src/app/app.css \
  src/features/editor/components/workspace.test.tsx
git commit -m "feat: render pen paths and dimensions"
```

---

### Task 6: Implement closed pen creation flow on the canvas

**Files:**
- Modify: `src/features/editor/canvas/svg-canvas.tsx`
- Modify: `src/features/editor/components/workspace.test.tsx`
- Modify: `src/features/editor/store/editor-store.ts` (only if canvas needs a small helper)

- [ ] **Step 1: Write failing interaction tests for closed pen creation**

Add workspace tests for:
- clicking the Pen tool
- placing anchors
- rejecting closure with fewer than three anchors
- closing by clicking the first anchor
- creating one selected shape after closure

Example shape-creation assertion:

```ts
expect(screen.getAllByText(/shape 1/i).length).toBeGreaterThan(0);
expect(screen.getByText(/pen shape/i)).toBeInTheDocument();
```

- [ ] **Step 2: Run the workspace test to verify it fails**

Run: `bun run test -- --run src/features/editor/components/workspace.test.tsx`
Expected: FAIL because pen authoring interactions do not exist yet

- [ ] **Step 3: Add draft pen authoring state to `svg-canvas.tsx`**

Keep it local to the component for v1:

```ts
const [draftPen, setDraftPen] = useState<PenDraft | null>(null);
```

Draft state should track:
- current anchors
- whether the pointer is dragging out a handle
- preview position for the active segment

- [ ] **Step 4: Implement click-to-add and click-first-anchor-to-close flow**

Minimum behavior:
- first click starts draft
- later clicks add anchors
- clicking the first anchor with `anchors.length >= 3` commits via `createPenPath()`

- [ ] **Step 5: Implement click-drag handle creation for new anchors**

When the pointer moves while creating an anchor, populate that anchor’s `outHandle` and the previous anchor’s complementary segment behavior so the path visually curves instead of staying all corners.

Do not try to perfect every Figma nuance in v1; just make handles explicit and stable.

- [ ] **Step 6: Run the workspace test to verify it passes**

Run: `bun run test -- --run src/features/editor/components/workspace.test.tsx`
Expected: PASS for pen creation/closure tests

- [ ] **Step 7: Commit the pen creation flow**

```bash
git add src/features/editor/canvas/svg-canvas.tsx \
  src/features/editor/components/workspace.test.tsx \
  src/features/editor/store/editor-store.ts
git commit -m "feat: add closed pen creation flow"
```

---

### Task 7: Implement pen editing gestures with grouped undo

**Files:**
- Modify: `src/features/editor/canvas/svg-canvas.tsx`
- Modify: `src/features/editor/canvas/pen-edit-layer.tsx`
- Modify: `src/features/editor/store/editor-store.ts`
- Modify: `src/features/editor/store/editor-store.test.ts`
- Modify: `src/features/editor/components/workspace.test.tsx`

- [ ] **Step 1: Write failing tests for anchor/handle/body editing with one-step undo**

Store-level example:

```ts
it('treats pen anchor drag as one undoable gesture', () => {
  const store = createEditorStore();
  // create pen shape
  // begin edit gesture
  // update anchor multiple times
  // end gesture
  // undo should restore the original anchor layout in one step
});
```

Workspace-level example:
- select pen shape
- drag whole body
- width/height overlay follows selection

- [ ] **Step 2: Run the targeted tests to verify they fail**

Run: `bun run test -- --run src/features/editor/store/editor-store.test.ts src/features/editor/components/workspace.test.tsx`
Expected: FAIL for pen editing/undo behavior

- [ ] **Step 3: Generalize gesture history in the store**

Replace rectangle-specific drag assumptions with shape-edit-agnostic gesture helpers, e.g.:

```ts
beginGesture()
endGesture()
```

Then map rectangle drags, pen body drags, anchor drags, and handle drags onto the same history grouping mechanism.

- [ ] **Step 4: Add store actions for pen anchor and handle updates**

Possible API shape:

```ts
updatePenAnchor(id, anchorIndex, point)
updatePenHandle(id, anchorIndex, handleKind, point)
```

Both must invalidate any cached flattened geometry.

- [ ] **Step 5: Wire drag gestures in `svg-canvas.tsx` and `pen-edit-layer.tsx`**

Handle three edit modes cleanly:
- dragging the whole shape body
- dragging an anchor
- dragging an in/out handle

Keep event ownership clear so selection clicks do not double-trigger editing.

- [ ] **Step 6: Run the targeted tests to verify they pass**

Run: `bun run test -- --run src/features/editor/store/editor-store.test.ts src/features/editor/components/workspace.test.tsx`
Expected: PASS

- [ ] **Step 7: Commit the editing + history work**

```bash
git add src/features/editor/canvas/svg-canvas.tsx \
  src/features/editor/canvas/pen-edit-layer.tsx \
  src/features/editor/store/editor-store.ts \
  src/features/editor/store/editor-store.test.ts \
  src/features/editor/components/workspace.test.tsx
git commit -m "feat: add pen editing with grouped undo"
```

---

### Task 8: Integrate pen shapes into destructive boolean operations and mixed-shape regressions

**Files:**
- Modify: `src/features/editor/store/editor-store.ts`
- Modify: `src/features/editor/store/editor-store.test.ts`
- Modify: `src/features/editor/components/workspace.test.tsx`
- Modify: `src/features/editor/components/right-panel.tsx` (only if selection behavior needs polish)

- [ ] **Step 1: Write failing boolean regression tests for mixed shapes**

Add store/workspace tests for:
- rect + pen-path union
- pen-path + pen-path union
- boolean output is generic `path`
- boolean result remains movable by drag

- [ ] **Step 2: Run the targeted tests to verify they fail**

Run: `bun run test -- --run src/features/editor/store/editor-store.test.ts src/features/editor/components/workspace.test.tsx`
Expected: FAIL if boolean conversion, translation, or selection semantics are incomplete

- [ ] **Step 3: Route boolean input conversion through `shapeToPolygonPaths()` everywhere**

Confirm `applyBoolean()` consumes shared conversion logic for `rect`, `pen-path`, and `path` with no local special cases left behind.

- [ ] **Step 4: Ensure boolean output stays generic and selected**

Do not attempt to reconstruct Bézier results. Preserve the approved behavior:
- inputs deleted
- one generic `path` inserted
- result selected
- result movable

- [ ] **Step 5: Run the targeted tests to verify they pass**

Run: `bun run test -- --run src/features/editor/store/editor-store.test.ts src/features/editor/components/workspace.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit the boolean integration**

```bash
git add src/features/editor/store/editor-store.ts \
  src/features/editor/store/editor-store.test.ts \
  src/features/editor/components/workspace.test.tsx \
  src/features/editor/components/right-panel.tsx
git commit -m "feat: support booleans with pen-authored shapes"
```

---

### Task 9: Sync docs, verify everything, and prepare execution handoff

**Files:**
- Modify: `journey/design.md`
- Modify: `journey/logs/2026-03-21-boolean-playground.md`
- Optional: `journey/research/` if flattening tolerances need notes during execution

- [ ] **Step 1: Update project memory**

Record:
- chosen pen-path architecture
- any real implementation deviations from the spec
- any tolerance values or editing constraints worth preserving

- [ ] **Step 2: Run the full test suite**

Run: `bun run test -- --run`
Expected: PASS with all tests green

- [ ] **Step 3: Run the production build**

Run: `bun run build`
Expected: PASS with successful Vite build

- [ ] **Step 4: Manually smoke-check the core flows**

Run: `bun run dev`
Verify in browser:
- rectangle creation still works
- pen creation works
- pen editing works
- selected dimensions appear only for selected pen shapes
- mixed booleans work
- boolean output remains movable
- undo/redo still works on your platform shortcut

- [ ] **Step 5: Commit docs/memory sync**

```bash
git add journey/design.md journey/logs/2026-03-21-boolean-playground.md
git commit -m "docs: update journey for pen tool implementation"
```

- [ ] **Step 6: Run final verification before claiming completion**

Run both again, fresh:
- `bun run test -- --run`
- `bun run build`

Expected: PASS / PASS

---

## Notes for the implementing agent
- Prefer small files over burying all pen behavior inside `svg-canvas.tsx`.
- Reuse shared conversion helpers instead of re-implementing `rect | pen-path | path` branching in multiple places.
- Do not preserve Bézier editability after boolean in v1.
- Do not add open-path support “while you’re here.”
- Keep dimensions minimal on canvas: width + height only.
- Keep area/perimeter in the inspector.
- Match the current drag-history convention: one drag gesture = one undo step.
