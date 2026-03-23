# Text Objects Design

Date: 2026-03-22
Status: Approved for planning

## Summary
Add real text objects to the SVG editor so users can place, edit, select, move, and inspect text on the canvas. Text objects are normal editor objects, but they are explicitly excluded from boolean operations.

## Goals
- Add true editable text objects to the canvas.
- Make text creation feel like a design tool: click to place, then type.
- Support inline editing and inspector-based editing.
- Keep text objects selectable and movable like other objects.
- Keep text outside the geometry/boolean system.

## Non-goals for v1
- Boolean operations on text
- Text-to-outline conversion
- Rotation
- Paragraph/wrapping text boxes
- Multiline layout tools
- Rich text formatting spans

## User-approved decisions
- This is a real text object feature, not just labels or annotations.
- Text is not boolean-able.
- Text should be created by clicking once to place, then typing.
- v1 text controls should support:
  - content
  - font size
  - font family
  - weight
  - alignment
  - color
- Editing should work both inline on canvas and in the inspector.
- Rotation is out of scope for v1.
- Text sizing should auto-size to content.

## Approaches considered

### Approach 1: Native SVG text objects
Store text in the editor state and render using SVG `<text>`, with a temporary HTML overlay for inline editing.

**Pros**
- Best fit for the current SVG canvas architecture
- Lightweight and direct
- Easy to move/select like existing objects
- Natural fit for point text with auto-size behavior

**Cons**
- Inline editing requires an HTML overlay instead of editing the SVG node directly
- Measuring text precisely can require careful DOM handling

### Approach 2: HTML overlay text layer
Render text as positioned HTML on top of the SVG canvas.

**Pros**
- Simpler native editing behavior
- Easy to reuse HTML form controls

**Cons**
- Harder to keep aligned with SVG coordinates
- More complexity for selection and hit testing
- Splits the rendering model across two layout systems

### Approach 3: Text as vector outlines from the start
Convert text to geometry and render as paths.

**Pros**
- Unified geometry representation

**Cons**
- Wrong model for editable text
- Overcomplicated for v1
- Loses normal text behavior immediately

## Recommended approach
Use **Approach 1**.

The canvas already uses SVG for all primary rendering, and text is not part of the boolean geometry system, so native SVG text plus a temporary HTML editing overlay is the cleanest fit.

## User-facing behavior

### Toolbar
Add a new **Text** tool to the top toolbar.

### Creation flow
In Text mode:
- the user clicks once on the canvas
- a new text object is created at that position
- it immediately enters inline edit mode
- the user types content directly

### Editing flow
After creation:
- single click selects the text object
- double-click enters inline edit mode
- the right inspector also allows editing text properties

### Commit / cancel behavior
While editing inline:
- Enter commits
- Escape commits/exits editing for v1
- blur commits

If the committed text is empty:
- delete the newly created or edited text object

### Movement and selection
Text objects should:
- appear in the left `Objects` list
- be selectable
- be movable by drag
- participate in the normal selection model
- support shift-click additive selection

## Boolean behavior
Text objects are **not boolean-able**.

Rules:
- if the current selection includes any `text` object, boolean actions should be disabled
- text objects should never enter geometry conversion helpers
- operation history should never record text in boolean operations

## Data model
Extend the shape system to include a `text` shape type.

### Proposed text shape
A text object should store:
- `id`
- `kind: 'text'`
- `name`
- `visible`
- `locked`
- `x`
- `y`
- `content`
- `fontSize`
- `fontFamily`
- `fontWeight`
- `textAlign`
- `fill`

No rotation field is needed in v1.

For v1, `x` and `y` should represent the point-text anchor location. Alignment should change how text is rendered around that anchor:
- `left` = anchor is text start
- `center` = anchor is text center
- `right` = anchor is text end

### Why text should be its own shape type
Text has a distinct lifecycle from geometric shapes:
- editable content rather than polygon geometry
- no boolean participation
- special inline editing state and text inspector controls

This should stay separate from `path` and `pen-path`.

## Rendering architecture

### Normal rendering
Use SVG `<text>` elements for normal display.

### Inline editing
When a text object enters edit mode:
- render a temporary HTML input/textarea overlay positioned over the canvas
- bind that overlay to the selected text object
- commit the result back into the store on blur / Enter / Escape

The overlay is editing UI only. The persisted object remains an SVG text object.

## Store behavior
The store will need support for:
- creating a text object
- updating text content
- updating text styling fields
- moving text objects
- deleting text objects when committed empty
- tracking which text object is currently being edited, or exposing enough state for canvas-local edit tracking

Undo/redo should work for:
- creation
- content edits
- movement
- inspector-driven styling changes

## Inspector behavior
When a text object is selected, the right panel should show a dedicated text inspector with controls for:
- content
- font size
- font family
- weight
- alignment
- color

This inspector is the persistent editing surface; inline editing is the direct manipulation surface.

## Naming and object list
Text objects should appear in the left panel as:
- `Text 1`
- `Text 2`
- etc.

This keeps naming consistent with:
- `Rect N`
- `Shape N`

## Interaction constraints
- Text uses point-text behavior with auto-size to content.
- No text wrapping or paragraph box layout in v1.
- No rotation in v1.
- While a text object is actively being edited inline, normal drag/select behavior for that object should pause until editing ends.

## Testing strategy
Add or update tests for:
- text tool appears in toolbar
- clicking the canvas creates a text object
- new text enters edit mode immediately
- inline editing commits content
- committing empty text deletes the object
- text appears in the left object list
- inspector updates text properties
- text objects can be selected and dragged
- undo/redo works for creation, edits, and movement
- boolean actions disable when text is in the selection

## File-level implementation direction
Anticipated touched areas:
- `src/features/editor/model/shape-types.ts`
- `src/features/editor/model/shape-factories.ts`
- `src/features/editor/store/editor-store.ts`
- `src/features/editor/canvas/svg-canvas.tsx`
- new text rendering/editing components under `src/features/editor/canvas/`
- new text inspector under `src/features/editor/inspector/`
- toolbar / workspace tests / store tests

## Recommended v1 scope
Ship the smallest version that still feels like a real design-tool text object:
1. text tool in toolbar
2. click-to-place point text
3. immediate inline edit on creation
4. double-click inline re-edit
5. inspector editing controls
6. movement + selection + undo/redo
7. boolean disabled when text is selected

This keeps the text model clean, matches the current SVG-based editor architecture, and avoids entangling text with the boolean geometry pipeline.
