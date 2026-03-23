# Pen Tool Custom Shapes Design

Date: 2026-03-21
Status: Approved for planning

## Summary
Add a Figma-style pen tool to the boolean playground so users can author custom closed shapes with control points, inspect simple dimensions, and use those shapes in the existing destructive boolean workflow.

## Goals
- Let users create custom non-rectangular shapes with a pen tool.
- Make authored pen shapes editable through anchors and Bézier control handles.
- Keep boolean operations working across rectangles, pen-authored shapes, and existing generic path shapes.
- Show lightweight dimensions for selected authored shapes without cluttering the canvas.

## Non-goals for v1
- Open paths
- Stroke-only shapes
- Multi-subpath authored objects
- Advanced Figma node-type switching UX
- Preserving Bézier editability through boolean results
- CAD-style edge-by-edge dimension systems

## User-approved decisions
- Pen interaction should feel like Figma, with control points and Bézier handles.
- Pen-created objects must be closed shapes only.
- Dimensions should show:
  - width
  - height
  - area
  - perimeter
- Dimensions should only appear when the shape is selected.
- Pen shapes should support direct editing after creation:
  - move the whole shape
  - move anchors
  - move control handles
- Boolean operations should flatten curves internally for geometry processing.
- Boolean outputs should become generic normal path objects, not Bézier-editable pen shapes.

## Approaches considered

### Approach 1: True Bézier editor + polygonized boolean
Store authored anchors and handles, render smooth SVG paths, and flatten curves into polygon approximations before boolean operations.

**Pros**
- Closest to the requested Figma-style behavior
- Best long-term authoring model
- Cleanly supports editing and boolean reuse

**Cons**
- Most implementation work
- Requires new shape type, editing interactions, flattening pipeline, and dimension logic

### Approach 2: Fake Bézier UI over polygon shapes
Expose handle-like UI while storing dense straight-line approximations internally.

**Pros**
- Easier boolean integration

**Cons**
- Poor fidelity versus real pen tooling
- Harder to maintain believable editing behavior
- Likely dead-end architecture

### Approach 3: Straight-segment polygon pen first
Ship a polygon pen in v1 and defer real curves.

**Pros**
- Fastest path to implementation

**Cons**
- Does not match the approved interaction goal
- Requires another major refactor later

## Recommended approach
Use **Approach 1**.

This is the only option that properly matches the approved “like Figma” interaction while still fitting the current polygon-based boolean engine through flattening.

## User-facing behavior

### Toolbar
Add a new **Pen** tool to the top toolbar alongside Select / Rectangle / Pan.

### Creation flow
In Pen mode:
- first click creates the first anchor
- click creates corner anchors
- click-drag creates anchors with Bézier handles
- clicking the first anchor closes the contour
- the close target should use a forgiving hit radius so closure is easy
- only closed contours can be committed as shapes
- at least three anchors are required before closure is valid

### Editing flow
When a pen-authored shape is selected:
- anchors are visible
- handle lines and handle knobs are visible
- dragging an anchor moves that anchor
- dragging a control handle reshapes the adjacent curve
- dragging the shape body moves the whole object

### Dimension overlays
When selected, the authored pen shape shows:
- width dimension on-canvas
- height dimension on-canvas
- area in the inspector
- perimeter in the inspector

The canvas overlay should stay minimal and avoid CAD-style annotation density.
For v1, generic boolean-result `path` objects can continue to rely on the existing inspector/path-info presentation unless dedicated dimension overlays are explicitly added later.

### Boolean behavior
Pen-authored shapes should participate in boolean operations exactly like other shapes:
- selected shapes are removed
- one replacement object remains
- replacement is a normal generic path object
- replacement can continue to be selected, moved, and used in later booleans

## Data model
Extend the current shape system from:
- `rect`
- `path`

to:
- `rect`
- `pen-path`
- `path`

### Shape semantics
- **`rect`**: existing authored rectangle
- **`pen-path`**: authored closed Bézier contour with anchors and handles
- **`path`**: generic polygon-backed path used for boolean outputs and non-authored shapes

### Why `pen-path` should be separate
Keeping `pen-path` separate from generic `path` preserves clean boundaries:
- authored curves keep editing data
- boolean output stays simple
- generic paths do not need to fake Bézier authoring state

### Internal representation
A `pen-path` should store:
- anchor points
- incoming/outgoing control handles per anchor as needed
- closed status
- visual style fields consistent with existing shapes

Derived, not stored permanently:
- SVG path string for rendering
- flattened polygon approximation for geometry work
- width / height / area / perimeter

The flattened polygon approximation should be treated as cached derived data and invalidated whenever anchors or handles change.

## Geometry strategy
The current boolean engine works on polygon paths. To preserve that architecture:
- `rect` converts to polygon via the existing rectangle pipeline
- `path` already provides polygon paths
- `pen-path` must flatten Bézier segments into polygon approximations before:
  - area calculations
  - perimeter calculations
  - bounds calculations
  - boolean operations

This keeps the editor visually curve-based while the geometry engine stays polygon-based.

Flattening should use a deterministic tolerance so:
- repeated edits produce stable derived geometry
- area/perimeter do not jitter unexpectedly
- boolean tests can assert consistent results

## Canvas architecture
Add a dedicated authored-curve layer and editing affordances on top of the existing SVG canvas.

Likely responsibilities:
- pen creation draft state
- committed pen shape rendering
- anchor/handle rendering when selected
- width/height overlay rendering when selected
- hit-target behavior for:
  - shape body drag
  - anchor drag
  - handle drag

## Store behavior
The editor store will need new actions for:
- begin pen creation
- add/update draft anchors and handles
- commit a closed pen shape
- move pen shape body
- move pen anchor
- move pen handle
- move generic `path` shapes by translation so boolean results remain normal movable objects
- convert selected shapes into polygon input for boolean

Undo/redo must treat pen creation and pen editing as first-class history operations.
Anchor drags, handle drags, and whole-shape drags should each collapse into a single undoable gesture from drag-start to drag-end, matching the current rectangle drag history behavior.

## Selection behavior
Selection rules stay consistent with the current editor:
- click to select
- shift-click for additive multi-select
- booleans allowed across mixed shape types
- selected object becomes the focus for dimensions and editing affordances

## Error handling and UX constraints
- Do not commit unclosed pen shapes.
- Do not allow closure with fewer than three anchors.
- Ignore degenerate closed contours that flatten to zero/near-zero area.
- If flattened geometry is invalid for boolean, do not modify scene state.
- Keep boolean button enablement simple: require at least two selected objects.

## Testing strategy
Add or update tests for:
- pen tool creation flow
- closing a pen contour
- rejecting closure with fewer than three anchors
- anchor + handle editing behavior
- Bézier flattening correctness at a reasonable approximation tolerance
- deterministic flattening output for the same authored curve input
- width/height derivation from selected pen shapes
- area/perimeter derivation from selected pen shapes
- boolean operations involving:
  - rect + pen-path
  - pen-path + pen-path
- destructive replacement still leaving one generic path output
- dragging generic boolean-result paths after replacement
- undo/redo for pen creation and editing
- one-step undo grouping for anchor/handle/body drag gestures

## File-level implementation direction
Anticipated touched areas:
- `src/features/editor/model/shape-types.ts`
- `src/features/editor/model/shape-factories.ts`
- `src/features/editor/store/editor-store.ts`
- `src/features/editor/canvas/svg-canvas.tsx`
- new pen/curve geometry helpers under `src/features/editor/geometry/`
- new canvas layers or components for pen rendering / handles / dimensions
- inspector components for area/perimeter display
- tests in `src/features/editor/components/` and `src/features/editor/store/`

## Migration / compatibility notes
- Existing rectangles and generic path results should remain valid.
- Pen-created shapes should join the same object list in the left panel.
- Boolean results should still use the generic `path` output model adopted by the destructive boolean refactor.

## Recommended v1 scope
Ship the smallest version that still matches the approved interaction:
1. closed Bézier pen creation
2. selected pen editing with anchors and handles
3. width/height overlay on canvas
4. area/perimeter in inspector
5. pen-path participation in destructive boolean through flattening
6. generic path output after boolean

This preserves the current architecture, delivers the requested Figma-like creation model, and avoids overcommitting to advanced vector-editor features too early.
