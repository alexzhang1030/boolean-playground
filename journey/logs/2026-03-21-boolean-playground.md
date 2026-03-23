# Boolean Playground Session Log

Date: 2026-03-21

## Implemented earlier in this session
- Bootstrapped React + TypeScript + Vite app.
- Added SVG canvas, workbench layout, rectangle creation, selection, boolean ops, store, tests.
- Added platform-specific undo/redo keyboard shortcuts.
- Fixed shift-multiselect bug caused by duplicate additive selection handling across `mousedown` and `click`.
- Changed drag history behavior so drag-start → drag-end is recorded as a single undoable operation.

## Destructive boolean refactor
- Switched boolean behavior to destructive replacement.
- Operated shapes are deleted after boolean application.
- One replacement path shape is inserted and selected.
- Left panel was collapsed into a single `Objects` list.
- Right panel now uses generic selection inspection plus `Path Info` for path-specific metadata.
- Source/result split semantics were removed from the main user flow.

## Process notes
- Project-level `AGENTS.md` was found and read.
- `journey/` was created and populated as the shared project memory.
- Bun command semantics are now used for verification.

## Debugging note: rectangle drawing bug
- Reproduced a manual drawing failure that was not covered by the original test path.
- Root cause: `SvgCanvas` only started drawing when `event.target === event.currentTarget`, which works in synthetic tests fired directly on the SVG but fails in real interaction when the visible canvas background or grid receives the initial pointer event.
- Added a regression test that starts rectangle drawing from the visible canvas background.
- Adjusted rectangle-mode mousedown handling so draw start happens before the select-mode background-only guard.
- Left the decorative background as non-interactive to better match intended event flow.

## Debugging note: rectangle start-point offset
- Reproduced a coordinate mismatch where the draft rectangle started away from the mouse position.
- Root cause: pointer coordinates were read in client-pixel space, but drawing happens in SVG viewBox space (`900 x 600`). When the canvas is displayed at a different size, the start point drifts.
- Added a regression test that mocks a scaled canvas and verifies new rectangles are placed in viewBox coordinates.
- Updated `SvgCanvas.getPoint()` to map client coordinates into SVG viewBox coordinates, with a `viewBox` attribute fallback for the test environment.

## Design note: pen-authored custom shapes
- Approved a new feature direction for a Figma-style pen tool.
- v1 scope: closed authored Bézier shapes only.
- Selected pen shapes should expose control-point editing plus lightweight dimensions.
- Dimensions approved for selected authored shapes:
  - width
  - height
  - area
  - perimeter
- Boolean operations should flatten authored curves internally and output one generic path replacement shape.
- Self-review of the written spec found a few missing details and tightened them:
  - generic boolean-result paths must remain movable
  - anchor/handle/body drags should be one undo gesture each
  - closure must require at least three anchors
  - curve flattening should be deterministic and cacheable
- Wrote the approved design into a spec for implementation planning.

## Planning note: pen tool implementation plan
- Wrote the implementation plan for closed authored pen shapes to `journey/plans/2026-03-21-pen-tool-custom-shapes.md`.
- The plan is structured around:
  - deterministic Bézier flattening helpers
  - a new `pen-path` authored shape type
  - store support for pen editing + generic path translation
  - canvas rendering/authoring/editing layers
  - mixed-shape destructive boolean regressions

## Implementation note: pen tool custom shapes
- Implemented deterministic authored-curve helpers:
  - SVG serialization for Bézier anchors
  - Bézier flattening into polygon paths
  - shared shape metrics for area/perimeter/bounds
- Added a new `pen-path` shape type and store creation/update actions.
- Added store support for translating:
  - rectangles
  - authored pen shapes
  - generic boolean-result paths
- Added toolbar support for the Pen tool.
- Added committed pen rendering and selected pen overlays.
- Implemented closed pen creation flow on canvas.
- Implemented selected pen editing for:
  - anchor dragging
  - handle dragging
  - grouped undo for edit gestures
- Added end-to-end regression coverage for mixed rectangle/pen destructive booleans.

## Design note: text objects
- Approved a new feature direction for real text objects on canvas.
- Text objects should:
  - be created by click-to-place
  - enter inline edit immediately
  - also support inspector editing
  - support content/font styling controls
- Text objects are explicitly not boolean-able.
- Empty text on commit should delete the object.
- Self-review tightened the spec to define point-text alignment around the anchor position.
- Wrote the approved design into a spec for implementation planning.

## Planning note: text objects implementation plan
- Wrote the implementation plan for real text objects to `journey/plans/2026-03-22-text-objects.md`.
- The plan is structured around:
  - a new `text` shape type and store primitives
  - SVG text rendering plus an HTML inline editor overlay
  - inspector editing for content and typography
  - drag/undo behavior for text objects
  - boolean gating when text is in the selection

## Implementation note: text objects (2026-03-22)
Implemented real text objects with full inline + inspector editing support:

### Task 1: Text shape model
- Added `TextShape` type with point-text semantics
- Added `createTextShape()` factory with default styling
- Added store primitives: `createText()`, `updateText()`, `deleteShape()`
- Added `'create-text'` to operation history types
- Verified with store test: text creation with default styling
- Committed as `079619e feat: add text shape model`

### Task 2: Toolbar and inspector awareness
- Added Text tool button to toolbar
- Created dedicated `TextInspector` with controls for:
  - content
  - font size
  - font family
  - weight
  - alignment
  - fill color
- Updated `RightPanel` to show `TextInspector` for text shapes
- Updated `SelectionInspector` to handle text without geometry fields
- Verified with workspace test: Text button existence
- Committed as `ed04650 feat: add text inspector controls`

### Task 3: SVG text rendering
- Created `TextLayer` for committed text rendering
- Added text-shape filter and layer mounting in `svg-canvas.tsx`
- Added selection styling for text objects
- Verified with workspace test: rendered text visibility
- Committed as `a14512a feat: render text objects on canvas`

### Task 4: Inline editing flow
- Created `TextEditorOverlay` with HTML input positioned over canvas
- Added canvas-local editing state: `editingTextId`, `editingTextValue`
- Implemented click-to-place creation with immediate inline editing
- Added coordinate mapping from SVG viewBox to client pixels for overlay positioning
- Implemented commit-on-blur with empty-delete behavior
- Added `.canvas-stage` wrapper and `.text-editor-overlay` styles
- Verified with workspace test: click-to-place + type + commit flow
- Committed as `72d68cc feat: add inline text creation flow`

### Task 5: Re-editing and deletion
- Implemented double-click to re-enter edit mode
- Added store tests for `updateText()` and `deleteShape()` with undo/redo
- Added workspace tests for:
  - double-click editing
  - empty commit deletion
  - undo/redo of text edits
- Verified empty text commits correctly delete objects
- Committed as `a41164a feat: support text re-editing and deletion`

### Task 6: Boolean gating
- Extended boolean eligibility logic in both `TopToolbar` and `BooleanPanel`
- Changed from count-only check to:
  - `selectedIds.length >= 2`
  - AND no text shapes in selection
- Added workspace regression test for boolean disabling with text
- Verified boolean buttons disable when text is part of selection
- Committed as `a2d5fbe feat: gate boolean ops when text is selected`

### Key implementation decisions
- Text editing uses a temporary HTML overlay, not direct SVG text editing
- Canvas-local editing state avoids polluting the global store
- Empty commits delete the object to avoid placeholder clutter
- Text alignment uses SVG `textAnchor` semantics (start/middle/end)
- Text translation works through the same `moveSelectedBy()` flow as other shapes
- Boolean gating checks shape types, not just selection count
- Text editing/deletion are history-backed for undo/redo correctness

### Current verification
- `bun run test -- --run` passed with **39 tests**
- `bun run build` passed
- Text objects work end-to-end:
  - click-to-place creation
  - inline editing
  - inspector editing
  - double-click re-editing
  - dragging
  - undo/redo
  - boolean disabling
