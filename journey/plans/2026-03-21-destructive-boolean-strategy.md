# Destructive Boolean Strategy Plan

Date: 2026-03-21
Status: Completed

## Goal
Change boolean behavior from non-destructive derived results to destructive replacement:
- remove operated shapes
- insert one replacement shape
- treat replacement as a normal object

## Completed updates
1. Updated the shape model to support normal path objects.
2. Replaced `result` semantics with destructive `path` replacement in the store.
3. Collapsed the left panel into a single `Objects` list.
4. Updated inspectors to work with generic selected shapes.
5. Flattened source-vs-result-specific view assumptions into a single `All` mode.
6. Updated tests to lock the new strategy.
7. Verified with Bun-based test/build commands.

## Notes
- Undo/redo remains intact under destructive replacement.
- Drag history remains grouped as a single operation.
- Platform-specific shortcut behavior remains in place.
