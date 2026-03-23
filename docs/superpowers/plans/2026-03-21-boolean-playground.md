# Boolean Playground Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a React playground with xTool Studio-inspired workbench UI for creating rectangles and performing 2D boolean operations with source/result dual views.

**Architecture:** Use Vite + React + TypeScript for the app shell, Zustand for editor state, SVG for rendering and interaction, and polygon-clipping for boolean geometry. Keep geometry pure and UI/store separated so source rectangles and derived result paths can be displayed independently or overlaid.

**Tech Stack:** React, TypeScript, Vite, Zustand, Vitest, Testing Library, SVG, polygon-clipping

---

## File Structure Map

- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`
- Create: `src/main.tsx`
- Create: `src/app/App.tsx`, `src/app/app-shell.tsx`, `src/app/app.css`
- Create: `src/features/editor/model/shape-types.ts`, `src/features/editor/model/geometry-types.ts`, `src/features/editor/model/operation-types.ts`, `src/features/editor/model/shape-factories.ts`
- Create: `src/features/editor/utils/ids.ts`, `src/features/editor/utils/colors.ts`
- Create: `src/features/editor/geometry/rect-to-polygon.ts`, `src/features/editor/geometry/normalize-paths.ts`, `src/features/editor/geometry/boolean-ops.ts`, `src/features/editor/geometry/bounds.ts`, `src/features/editor/geometry/area.ts`, `src/features/editor/geometry/path-to-svg.ts`
- Create: `src/features/editor/store/history.ts`, `src/features/editor/store/editor-store.ts`, `src/features/editor/store/selectors.ts`
- Create: `src/features/editor/canvas/grid.tsx`, `src/features/editor/canvas/rect-layer.tsx`, `src/features/editor/canvas/result-layer.tsx`, `src/features/editor/canvas/selection-layer.tsx`, `src/features/editor/canvas/interaction-overlay.tsx`, `src/features/editor/canvas/svg-canvas.tsx`
- Create: `src/features/editor/inspector/selection-inspector.tsx`, `src/features/editor/inspector/boolean-panel.tsx`, `src/features/editor/inspector/result-inspector.tsx`
- Create: `src/features/editor/components/top-toolbar.tsx`, `src/features/editor/components/left-panel.tsx`, `src/features/editor/components/right-panel.tsx`, `src/features/editor/components/bottom-stack.tsx`, `src/features/editor/components/workspace.tsx`
- Create: `src/test/setup.ts`, `src/features/editor/geometry/boolean-ops.test.ts`, `src/features/editor/store/editor-store.test.ts`, `src/features/editor/components/workspace.test.tsx`

## Library Decisions

- Boolean engine: `polygon-clipping`
- State management: `zustand`
- Test runner: `vitest`
- UI testing: `@testing-library/react`, `@testing-library/user-event`
- Styling: plain CSS with variables for studio-like dark theme

## Task 1: Bootstrap the React app and test harness

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `src/app/App.tsx`
- Create: `src/test/setup.ts`

- [ ] **Step 1: Write the failing smoke test for app boot**

```tsx
import { render, screen } from '@testing-library/react';
import App from './App';

test('renders boolean playground title', () => {
  render(<App />);
  expect(screen.getByText(/boolean playground/i)).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run src/app/App.test.tsx`
Expected: FAIL because app files and test config do not exist yet.

- [ ] **Step 3: Create Vite + React + TypeScript app shell and test config**
- [ ] **Step 4: Add minimal `App` implementation with visible title**
- [ ] **Step 5: Run smoke test to verify it passes**

Run: `npm test -- --run src/app/App.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add package.json tsconfig.json vite.config.ts index.html src/main.tsx src/app/App.tsx src/test/setup.ts src/app/App.test.tsx
git commit -m "feat: bootstrap react boolean playground"
```

## Task 2: Define editor domain models and geometry primitives

**Files:**
- Create: `src/features/editor/model/shape-types.ts`
- Create: `src/features/editor/model/geometry-types.ts`
- Create: `src/features/editor/model/operation-types.ts`
- Create: `src/features/editor/model/shape-factories.ts`
- Create: `src/features/editor/utils/ids.ts`
- Create: `src/features/editor/utils/colors.ts`
- Test: `src/features/editor/store/editor-store.test.ts`

- [ ] **Step 1: Write the failing store/model test for creating default rectangles and operation records**
- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run src/features/editor/store/editor-store.test.ts`
Expected: FAIL because model and store files do not exist yet.

- [ ] **Step 3: Implement shape, point, polygon path, operation, and view/tool types**
- [ ] **Step 4: Add shape factory helpers and deterministic ids/naming helpers**
- [ ] **Step 5: Run test to verify types/helpers support the test and it passes**

Run: `npm test -- --run src/features/editor/store/editor-store.test.ts`
Expected: PASS for model-oriented assertions

- [ ] **Step 6: Commit**

```bash
git add src/features/editor/model src/features/editor/utils src/features/editor/store/editor-store.test.ts
git commit -m "feat: add editor domain models"
```

## Task 3: Build pure geometry helpers and boolean operations

**Files:**
- Create: `src/features/editor/geometry/rect-to-polygon.ts`
- Create: `src/features/editor/geometry/normalize-paths.ts`
- Create: `src/features/editor/geometry/boolean-ops.ts`
- Create: `src/features/editor/geometry/bounds.ts`
- Create: `src/features/editor/geometry/area.ts`
- Create: `src/features/editor/geometry/path-to-svg.ts`
- Test: `src/features/editor/geometry/boolean-ops.test.ts`

- [ ] **Step 1: Write the failing geometry tests for union, subtract, intersect, xor, bounds, and area**
- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run src/features/editor/geometry/boolean-ops.test.ts`
Expected: FAIL because geometry module does not exist yet.

- [ ] **Step 3: Implement rectangle-to-polygon conversion and polygon-clipping adapters**
- [ ] **Step 4: Implement normalization to `PolygonPath[]`, result bounds, area, and SVG path conversion**
- [ ] **Step 5: Run geometry test to verify it passes**

Run: `npm test -- --run src/features/editor/geometry/boolean-ops.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/features/editor/geometry src/features/editor/geometry/boolean-ops.test.ts
git commit -m "feat: add boolean geometry engine"
```

## Task 4: Implement editor store with history and boolean actions

**Files:**
- Create: `src/features/editor/store/history.ts`
- Create: `src/features/editor/store/editor-store.ts`
- Create: `src/features/editor/store/selectors.ts`
- Modify: `src/features/editor/store/editor-store.test.ts`

- [ ] **Step 1: Write failing tests for create-rect, select, move, boolean result creation, and undo/redo**
- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run src/features/editor/store/editor-store.test.ts`
Expected: FAIL because the store actions are not implemented yet.

- [ ] **Step 3: Implement Zustand store state, snapshots, and actions**
- [ ] **Step 4: Wire boolean actions to geometry helpers and operation stack records**
- [ ] **Step 5: Implement view mode, active result selection, and subtract ordering rule**
- [ ] **Step 6: Run store tests to verify they pass**

Run: `npm test -- --run src/features/editor/store/editor-store.test.ts`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/features/editor/store src/features/editor/store/editor-store.test.ts
 git commit -m "feat: add editor state and history"
```

## Task 5: Build the studio-style application shell and panels

**Files:**
- Create: `src/app/app-shell.tsx`
- Create: `src/app/app.css`
- Create: `src/features/editor/components/top-toolbar.tsx`
- Create: `src/features/editor/components/left-panel.tsx`
- Create: `src/features/editor/components/right-panel.tsx`
- Create: `src/features/editor/components/bottom-stack.tsx`
- Create: `src/features/editor/components/workspace.tsx`
- Modify: `src/app/App.tsx`
- Test: `src/features/editor/components/workspace.test.tsx`

- [ ] **Step 1: Write the failing UI test for rendering toolbar, layers, canvas region, inspector, and operation stack**
- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run src/features/editor/components/workspace.test.tsx`
Expected: FAIL because the layout components do not exist yet.

- [ ] **Step 3: Implement the shell layout and dark theme styles**
- [ ] **Step 4: Render toolbar controls, panel sections, and placeholder workspace wiring to the store**
- [ ] **Step 5: Run layout test to verify it passes**

Run: `npm test -- --run src/features/editor/components/workspace.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/app src/features/editor/components src/features/editor/components/workspace.test.tsx
git commit -m "feat: add boolean playground workbench shell"
```

## Task 6: Render source rectangles and result paths in SVG

**Files:**
- Create: `src/features/editor/canvas/grid.tsx`
- Create: `src/features/editor/canvas/rect-layer.tsx`
- Create: `src/features/editor/canvas/result-layer.tsx`
- Create: `src/features/editor/canvas/selection-layer.tsx`
- Create: `src/features/editor/canvas/svg-canvas.tsx`
- Modify: `src/features/editor/components/workspace.tsx`
- Modify: `src/features/editor/components/workspace.test.tsx`

- [ ] **Step 1: Write the failing UI test for displaying source rectangles and derived result SVG paths**
- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run src/features/editor/components/workspace.test.tsx`
Expected: FAIL because the SVG canvas and layers are not rendered yet.

- [ ] **Step 3: Implement grid and SVG layers for source, result, and selected overlays**
- [ ] **Step 4: Wire Source / Result / Overlay modes to conditional rendering**
- [ ] **Step 5: Run UI test to verify it passes**

Run: `npm test -- --run src/features/editor/components/workspace.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/features/editor/canvas src/features/editor/components/workspace.tsx src/features/editor/components/workspace.test.tsx
git commit -m "feat: render source and result shapes in svg"
```

## Task 7: Add canvas interactions for selection, multi-select, drag, and rectangle creation

**Files:**
- Create: `src/features/editor/canvas/interaction-overlay.tsx`
- Modify: `src/features/editor/canvas/svg-canvas.tsx`
- Modify: `src/features/editor/store/editor-store.ts`
- Modify: `src/features/editor/components/workspace.test.tsx`

- [ ] **Step 1: Write the failing interaction tests for click-select, shift multi-select, drag-move, and rect tool creation**
- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run src/features/editor/components/workspace.test.tsx`
Expected: FAIL because interaction handlers are not implemented yet.

- [ ] **Step 3: Implement pointer interaction state and selection rules**
- [ ] **Step 4: Implement dragging selected rectangles**
- [ ] **Step 5: Implement rectangle drawing tool with drag-to-create behavior**
- [ ] **Step 6: Run interaction tests to verify they pass**

Run: `npm test -- --run src/features/editor/components/workspace.test.tsx`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/features/editor/canvas src/features/editor/store/editor-store.ts src/features/editor/components/workspace.test.tsx
git commit -m "feat: add canvas editing interactions"
```

## Task 8: Connect boolean controls, inspector, and operation stack

**Files:**
- Create: `src/features/editor/inspector/selection-inspector.tsx`
- Create: `src/features/editor/inspector/boolean-panel.tsx`
- Create: `src/features/editor/inspector/result-inspector.tsx`
- Modify: `src/features/editor/components/right-panel.tsx`
- Modify: `src/features/editor/components/left-panel.tsx`
- Modify: `src/features/editor/components/bottom-stack.tsx`
- Modify: `src/features/editor/components/top-toolbar.tsx`
- Modify: `src/features/editor/components/workspace.test.tsx`

- [ ] **Step 1: Write the failing UI test for executing a boolean action and showing the new result in layers, inspector, and stack**
- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run src/features/editor/components/workspace.test.tsx`
Expected: FAIL because boolean controls and inspector bindings are incomplete.

- [ ] **Step 3: Implement toolbar and right-panel boolean actions bound to selected shapes**
- [ ] **Step 4: Implement selection inspector and result debug info**
- [ ] **Step 5: Implement left-panel grouping for source/results and bottom operation stack entries**
- [ ] **Step 6: Run UI test to verify it passes**

Run: `npm test -- --run src/features/editor/components/workspace.test.tsx`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/features/editor/inspector src/features/editor/components src/features/editor/components/workspace.test.tsx
git commit -m "feat: add inspector and boolean operation panels"
```

## Task 9: Final polish, seed data, and full verification

**Files:**
- Modify: `src/app/App.tsx`
- Modify: `src/app/app.css`
- Modify: any touched editor files for cleanup

- [ ] **Step 1: Write or extend failing tests for initial seed data and reset behavior if still uncovered**
- [ ] **Step 2: Run targeted test to verify it fails**
- [ ] **Step 3: Add polished seed data, reset action, disabled states, and visual refinements**
- [ ] **Step 4: Run all tests**

Run: `npm test -- --run`
Expected: PASS

- [ ] **Step 5: Run production build**

Run: `npm run build`
Expected: successful Vite production build

- [ ] **Step 6: Commit**

```bash
git add src package.json tsconfig.json vite.config.ts index.html
git commit -m "feat: finalize boolean playground v1"
```
