# Boolean Playground Design Snapshot

Last updated: 2026-03-22 (post-text-objects)

## Current Project
A React + TypeScript + Vite playground for 2D boolean operations on rectangles and authored shapes, styled and structured like an xTool Studio-style workbench.

## Current Effective Strategy

### Core interaction model
- Canvas uses SVG with an independent geometry/state model.
- Users can create rectangles directly on the canvas.
- Users can create custom closed pen shapes with a Figma-style pen workflow.
- Users can create real text objects on the canvas via click-to-place.
- Users select one or more objects and run boolean operations where supported.
- Dragging is undoable as a single operation from drag-start to drag-end.
- Keyboard shortcuts are platform-specific:
  - Apple platforms: `Cmd+Z`, `Cmd+Shift+Z`
  - Non-Apple platforms: `Ctrl+Z`, `Ctrl+Shift+Z`

### Boolean strategy
- Boolean operations are **destructive**.
- After a boolean operation, the selected input shapes are removed.
- The operation produces exactly **one replacement path shape**.
- That replacement behaves like a normal editable/selectable object.
- The UI no longer treats boolean outputs as a separate conceptual class of object.
- Text objects are explicitly out of the boolean system.

### Pen-authored custom shapes
- A Pen tool exists in the toolbar.
- Pen-created objects are closed authored Bézier shapes only.
- Authored pen shapes use anchors plus in/out Bézier handles.
- Pen shapes can be:
  - created
  - selected
  - moved as whole shapes
  - edited by dragging anchors
  - edited by dragging handles
- Pen curves are flattened internally for:
  - bounds
  - area
  - perimeter
  - boolean operations
- Boolean outputs remain generic normal `path` shapes rather than authored Bézier shapes.

### Text objects (implemented)
- A Text tool creates point-text objects on the canvas.
- Text is point-text only, auto-sized to content.
- Text is created by click-to-place, then immediate inline typing via an HTML overlay.
- Text editing works both inline (double-click) and via the inspector.
- Text supports:
  - content
  - font size
  - font family
  - weight
  - alignment (left/center/right with anchor semantics)
  - color
- Text does not support rotation in v1.
- Text is explicitly not boolean-able; boolean actions disable when text is selected.
- Empty text commits result in object deletion rather than empty placeholders.
- Text editing and deletion are undo/redo-backed like other operations.

### Dimensions and inspection
- Selected authored pen shapes show width/height overlays on canvas.
- Selected authored pen shapes show area/perimeter in the right inspector.
- Generic boolean-result paths still use the existing `Path Info` inspector presentation.
- Upcoming text objects should use a dedicated text inspector rather than geometry panels.

## UI direction
- Left panel uses a single `Objects` list.
- Right panel inspects the selected object generically, then shows type-specific controls.
- Authored pen shapes expose editing affordances on canvas when selected.
- Text should edit inline via a temporary overlay and persist through the inspector.
- Operation stack remains for history/debugging, even though the object model is destructive.

## Important constraints
- Keep the implementation lightweight and playground-friendly.
- Prefer small, test-backed changes.
- Preserve undo/redo correctness while changing boolean semantics.
- Pen v1 is scoped to one closed contour with lightweight editing.
- Boolean results are not re-authored into editable Bézier shapes.
- Text v1 is point text only and stays outside geometry conversion.

## Current status
- Destructive boolean strategy is implemented.
- Old source/result split semantics have been removed from the main UI flow.
- Drawing interaction bugs around background hit-testing and SVG coordinate mapping were fixed.
- Closed pen creation is implemented.
- Selected pen editing with grouped undo is implemented.
- Mixed rectangle/pen destructive booleans are implemented.
- Text objects are fully implemented with inline editing, inspector controls, and boolean gating.
- **All 39 tests passing** (fixed vitest/jsdom environment).
- **Production build successful** (197KB gzipped: 62KB).
- **Application fully functional** on SVG architecture.

## PixiJS Migration Exploration (Archived)

A comprehensive PixiJS v8 migration was **designed and partially implemented** but ultimately **not pursued** due to interaction system complexity.

### Completed Work
- ✅ Full architecture design (`docs/superpowers/specs/2026-03-22-pixijs-v8-migration-design.md`)
- ✅ Phase 1-5 implementation (95% complete)
- ✅ Rendering system working (all 4 shape types)
- ✅ Visual effects working (hover, selection glow)
- ❌ Interaction system had event propagation issues

### Lessons Learned
1. **SVG is sufficient** for current scale (<100 shapes)
2. **Interaction complexity** - PixiJS event system more complex than DOM
3. **Development velocity** - SVG + React patterns are faster
4. **Testing** - DOM/SVG easier to test than Canvas

### Recommendation
**Stick with SVG** unless real performance bottleneck emerges in production. PixiJS migration design serves as reference for future optimization if needed.

### Branch Location
Experimental implementation preserved at `feature/pixijs-migration` branch for future reference (not merged).
