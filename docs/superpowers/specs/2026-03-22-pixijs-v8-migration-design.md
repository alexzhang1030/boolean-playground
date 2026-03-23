# PixiJS v8 Migration Design

**Date**: 2026-03-22  
**Status**: Approved  
**Author**: Architecture Discussion with User

## Executive Summary

Migrate the Boolean Playground from **React + SVG** rendering to **React + PixiJS v8** rendering to enable advanced visual effects and improved performance. The migration uses a **layered hybrid architecture** that preserves the existing Zustand store and React UI while replacing the SVG rendering layer with PixiJS Canvas/WebGL.

**Key Goals**:
- Enable advanced interaction feedback (hover effects, selection highlights, smooth animations)
- Optimize performance for handling hundreds of shapes
- Maintain all existing functionality (rectangles, pen tool, text, boolean operations)
- Keep development experience clean with React + TypeScript

**Migration Strategy**: Complete one-time migration on a new branch, ensuring architectural consistency.

---

## Motivation

### Primary Driver: Functional Enhancement (Option B)

The migration is motivated by the need for:

1. **Enhanced Interaction Feedback**
   - Hover glow effects on shapes
   - Smooth selection highlighting
   - Real-time drag preview effects
   - Visual snap-to-grid guides

2. **Performance Optimization**
   - Handle 100+ shapes smoothly
   - Real-time boolean operation previews
   - Smooth pan/zoom (future consideration)
   - Reduced rendering overhead for complex paths

3. **WebGL Capabilities**
   - Filters and blend modes
   - Advanced visual effects
   - Hardware-accelerated rendering

---

## Architecture Overview

### Selected Approach: Layered Hybrid Architecture (Option C)

```
┌─────────────────────────────────────────────────┐
│              Application Layer                   │
│  (React Components + Zustand Store)             │
│  - Unchanged: Store, UI Panels, Inspectors      │
└────────────────┬────────────────────────────────┘
                 │
┌────────────────▼────────────────────────────────┐
│           Adapter Layer (NEW)                    │
│                                                  │
│  PixiAdapter                                     │
│  ├─ ShapeSynchronizer (State→Render sync)       │
│  ├─ InteractionBridge (PixiJS→Store actions)    │
│  └─ EffectController (Visual effects)           │
└────────────────┬────────────────────────────────┘
                 │
┌────────────────▼────────────────────────────────┐
│         Rendering Layer (PixiJS v8)              │
│                                                  │
│  PixiJS Application                              │
│  ├─ Renderers/                                   │
│  │   ├─ RectRenderer                             │
│  │   ├─ PathRenderer                             │
│  │   ├─ PenPathRenderer                          │
│  │   └─ TextRenderer                             │
│  ├─ Interactions/                                │
│  │   ├─ SelectionManager                         │
│  │   ├─ DragController                           │
│  │   └─ HoverEffects                             │
│  └─ Effects/                                     │
│      ├─ HighlightFilter                          │
│      ├─ GlowEffect                               │
│      └─ ShadowEffect                             │
└──────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────┐
│      HTML Overlay Layer (PRESERVED)               │
│  TextEditorOverlay (for text editing)            │
└──────────────────────────────────────────────────┘
```

### Why This Approach?

**Pros**:
- ✅ Clear separation of concerns (React = state, PixiJS = rendering)
- ✅ Excellent performance with predictable behavior
- ✅ Easy to test (each layer independently testable)
- ✅ Flexible for adding new effects
- ✅ Maintains React development experience

**Cons**:
- ⚠️ Requires careful Adapter layer design
- ⚠️ Initial setup complexity

**Alternatives Considered**:
- **Option A (Minimal Adapter)**: Too much React overhead, suboptimal performance
- **Option B (PixiJS-Centric)**: Loses React ecosystem benefits, harder to maintain

---

## Technology Stack

### Core Dependencies

```json
{
  "dependencies": {
    "pixi.js": "^8.0.0",           // Core rendering engine
    "pixi-filters": "^6.0.0",      // Visual effects (optional)
    "polygon-clipping": "^0.15.7",  // Preserved for boolean ops
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "zustand": "^5.0.3"
  }
}
```

### PixiJS Integration Strategy

**Selected: Custom Hook Integration (Option B)**

```tsx
const canvasRef = usePixiCanvas({
  shapes,
  onInteraction
});

return <div ref={canvasRef} />
```

**Why**:
- Complete control over rendering lifecycle
- Best performance (direct PixiJS access)
- Flexible for custom optimizations
- No dependency on experimental React renderers

**Alternatives Considered**:
- **@pixi/react**: Limited low-level control, sparse documentation
- **Custom Reconciler**: Over-engineered for this use case

### Text Editing Strategy

**Selected: HTML Overlay (Option A) - PRESERVED**

Keep the current approach:
- PixiJS Text for display rendering
- HTML `<input>` overlay for editing
- Coordinate transformation between PixiJS and DOM

**Why**:
- Best user experience (native input handling)
- Already implemented and working well
- Supports IME, copy/paste, selection natively
- Not worth reimplementing for "purity"

---

## Data Flow Architecture

### Complete Data Flow

```
User Interaction
    ↓
PixiJS Event (pointerdown/move/up)
    ↓
InteractionManager → ToolHandler
    ↓
Store Action (createRect, selectShape, moveSelectedBy...)
    ↓
Zustand Store Update
    ↓
React useEffect (detects change)
    ↓
PixiAdapter.syncShapes/syncSelection/syncTool
    ↓
ShapeSynchronizer (Diff Algorithm)
    ↓
Renderer.update() / Renderer.render()
    ↓
PixiJS DisplayObject Update
    ↓
WebGL/Canvas Rendering
```

### Key Principles

1. **Single Source of Truth**: Zustand Store remains the only state authority
2. **Unidirectional Flow**: Store → Adapter → PixiJS (no back-propagation)
3. **Event Translation**: PixiJS events convert to Store actions at the boundary
4. **Incremental Updates**: Only changed objects re-render

---

## Adapter Layer Design

### 1. PixiAdapter - Main Coordinator

```typescript
class PixiAdapter {
  private app: Application;
  private renderersMap: Map<string, DisplayObject>;
  private synchronizer: ShapeSynchronizer;
  private interactionManager: InteractionManager;
  private effectController: EffectController;
  
  async init(container: HTMLElement, store: EditorStore): Promise<void> {
    // Initialize PixiJS v8 (async)
    this.app = new Application();
    await this.app.init({
      width: 900,
      height: 600,
      background: 0x111827,
      resolution: window.devicePixelRatio,
      autoDensity: true,
    });
    
    container.appendChild(this.app.canvas);
    
    this.synchronizer = new ShapeSynchronizer(this.renderersMap);
    this.interactionManager = new InteractionManager(this.app, store, this.renderersMap);
    this.effectController = new EffectController();
  }
  
  syncShapes(shapes: Shape[]): void {
    this.synchronizer.sync(shapes, this.app.stage);
  }
  
  syncSelection(selectedIds: string[]): void {
    this.effectController.updateSelection(selectedIds, this.renderersMap);
  }
  
  syncTool(tool: ToolMode): void {
    this.interactionManager.setTool(tool);
  }
  
  destroy(): void {
    this.app.destroy(true, { children: true });
  }
}
```

### 2. ShapeSynchronizer - Incremental Updates

**Core Algorithm**:

```typescript
class ShapeSynchronizer {
  private cache = new Map<string, { hash: string, displayObject: DisplayObject }>();
  
  sync(shapes: Shape[], container: Container): void {
    const currentIds = new Set(shapes.map(s => s.id));
    
    // 1. Remove deleted shapes
    for (const [id, cached] of this.cache) {
      if (!currentIds.has(id)) {
        cached.displayObject.destroy();
        this.cache.delete(id);
      }
    }
    
    // 2. Add or update shapes
    for (const shape of shapes) {
      const cached = this.cache.get(shape.id);
      const hash = this.computeHash(shape);
      
      if (!cached) {
        // Create new
        const renderer = this.getRenderer(shape.kind);
        const displayObject = renderer.render(shape, container);
        this.cache.set(shape.id, { hash, displayObject });
      } else if (cached.hash !== hash) {
        // Update existing
        const renderer = this.getRenderer(shape.kind);
        renderer.update(shape, cached.displayObject);
        cached.hash = hash;
      }
      // Same hash = skip update
    }
    
    // 3. Update z-order
    this.updateZOrder(shapes, container);
  }
  
  private computeHash(shape: Shape): string {
    // Fast hash of render-affecting properties
    // Only includes: position, size, colors, content
    // Excludes: id, name, locked, visible (handled separately)
  }
}
```

**Performance Strategy**:
- **Diff Algorithm**: O(n) comparison using hash
- **Lazy Updates**: Skip unchanged objects
- **Object Pool**: Reuse Graphics/Text instances (future optimization)

### 3. InteractionBridge - Event Translation

```typescript
class InteractionBridge {
  constructor(app: Application, store: EditorStore) {
    this.setupCanvasEvents(app.stage);
  }
  
  private setupCanvasEvents(stage: Container): void {
    stage.eventMode = 'static';
    stage.hitArea = app.screen;
    
    stage.on('pointerdown', (e: FederatedPointerEvent) => {
      const tool = this.store.getState().tool;
      const point = e.global;
      
      if (tool === 'rect') {
        // Start rectangle drawing
      } else if (tool === 'text') {
        this.store.getState().createText({ x: point.x, y: point.y, content: '' });
      }
      // ... other tools
    });
    
    stage.on('pointermove', (e: FederatedPointerEvent) => {
      // Handle drag, hover
    });
    
    stage.on('pointerup', (e: FederatedPointerEvent) => {
      // Finalize drawing, end drag
    });
  }
}
```

### 4. React Integration Hook

```typescript
export function usePixiCanvas() {
  const canvasRef = useRef<HTMLDivElement>(null);
  const adapterRef = useRef<PixiAdapter | null>(null);
  
  const shapes = useEditorStore(state => state.shapes);
  const shapeOrder = useEditorStore(state => state.shapeOrder);
  const selectedIds = useEditorStore(state => state.selectedIds);
  const tool = useEditorStore(state => state.tool);
  
  // Initialize (async) - React 18 Concurrent Mode safe
  useEffect(() => {
    if (!canvasRef.current) return;
    
    let mounted = true;
    let adapterInstance: PixiAdapter | null = null;
    const adapter = new PixiAdapter();
    
    adapter.init(canvasRef.current, useEditorStore.getState())
      .then(() => {
        if (mounted) {
          adapterRef.current = adapter;
          adapterInstance = adapter;
        } else {
          // Race condition: component unmounted during init
          adapter.destroy();
        }
      })
      .catch((error) => {
        console.error('Failed to initialize PixiJS:', error);
        // TODO: Set error state and show fallback UI
      });
    
    return () => {
      mounted = false;
      if (adapterInstance) {
        adapterInstance.destroy();
      }
      adapterRef.current = null;
    };
  }, []);
  
  // Sync shapes
  useEffect(() => {
    if (!adapterRef.current) return;
    const orderedShapes = shapeOrder.map(id => shapes[id]).filter(Boolean);
    adapterRef.current.syncShapes(orderedShapes);
  }, [shapes, shapeOrder]);
  
  // Sync selection
  useEffect(() => {
    if (!adapterRef.current) return;
    adapterRef.current.syncSelection(selectedIds);
  }, [selectedIds]);
  
  // Sync tool
  useEffect(() => {
    if (!adapterRef.current) return;
    adapterRef.current.syncTool(tool);
  }, [tool]);
  
  return canvasRef;
}
```

---

## Error Handling & Fallback Strategy

### 1. Initialization Errors

**Scenario**: WebGL not available, canvas context creation fails

```typescript
class PixiAdapter {
  async init(container: HTMLElement, store: EditorStore): Promise<void> {
    try {
      this.app = new Application();
      
      await this.app.init({
        width: 900,
        height: 600,
        background: 0x111827,
        resolution: window.devicePixelRatio,
        autoDensity: true,
        preference: 'webgl', // Try WebGL first
      });
      
      container.appendChild(this.app.canvas);
      
      // Rest of initialization...
      this.initialized = true;
      
    } catch (error) {
      console.error('PixiJS initialization failed:', error);
      
      // Fallback: Try Canvas2D
      try {
        this.app = new Application();
        await this.app.init({
          ...config,
          preference: 'webgpu', // or 'webgl2' -> 'webgl' -> 'canvas'
        });
        container.appendChild(this.app.canvas);
        this.initialized = true;
      } catch (fallbackError) {
        // Ultimate fallback: Throw and show error UI
        throw new Error('Failed to initialize rendering engine. WebGL not supported.');
      }
    }
  }
}
```

**React Error Boundary**:

```tsx
class CanvasErrorBoundary extends React.Component<Props, State> {
  state = { hasError: false, error: null };
  
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  
  render() {
    if (this.state.hasError) {
      return (
        <div className="canvas-error">
          <p>Canvas rendering failed. Please try:</p>
          <ul>
            <li>Enable hardware acceleration in browser settings</li>
            <li>Update your graphics drivers</li>
            <li>Try a different browser (Chrome recommended)</li>
          </ul>
          <button onClick={() => window.location.reload()}>Retry</button>
        </div>
      );
    }
    
    return this.props.children;
  }
}

// Usage in Workspace
<CanvasErrorBoundary>
  <div ref={usePixiCanvas()} />
</CanvasErrorBoundary>
```

### 2. Renderer Errors

**Scenario**: Invalid shape data, corrupted geometry

```typescript
class RectRenderer implements ShapeRenderer {
  render(shape: RectShape, container: Container): Graphics {
    try {
      // Validate shape data
      if (shape.width < 0 || shape.height < 0) {
        console.warn(`Invalid rect dimensions for ${shape.id}`);
        return this.renderErrorPlaceholder(shape, container);
      }
      
      const graphics = new Graphics();
      this.draw(shape, graphics);
      container.addChild(graphics);
      return graphics;
      
    } catch (error) {
      console.error(`Failed to render rect ${shape.id}:`, error);
      return this.renderErrorPlaceholder(shape, container);
    }
  }
  
  private renderErrorPlaceholder(shape: RectShape, container: Container): Graphics {
    // Render a red X or error indicator
    const graphics = new Graphics();
    graphics.rect(shape.x, shape.y, 50, 50);
    graphics.stroke({ width: 2, color: 0xFF0000 });
    graphics.moveTo(shape.x, shape.y);
    graphics.lineTo(shape.x + 50, shape.y + 50);
    graphics.moveTo(shape.x + 50, shape.y);
    graphics.lineTo(shape.x, shape.y + 50);
    graphics.stroke({ width: 2, color: 0xFF0000 });
    container.addChild(graphics);
    return graphics;
  }
}
```

### 3. Event Handler Errors

**Strategy**: Wrap event handlers in try-catch to prevent crashes

```typescript
class InteractionManager {
  private handlePointerDown = (e: FederatedPointerEvent) => {
    try {
      const tool = this.store.getState().tool;
      const handler = this.toolHandlers.get(tool);
      handler?.onPointerDown(e);
    } catch (error) {
      console.error('Error in pointerdown handler:', error);
      // Don't crash the app, but log for debugging
      // Could also show a toast notification to user
    }
  };
}
```

### 4. Memory/Resource Errors

**Scenario**: Too many shapes, out of memory

```typescript
class ShapeSynchronizer {
  private static MAX_SHAPES = 1000;
  
  sync(shapes: Shape[], container: Container): void {
    if (shapes.length > ShapeSynchronizer.MAX_SHAPES) {
      console.warn(`Shape count (${shapes.length}) exceeds limit. Performance may degrade.`);
      // Could implement: Render only visible shapes, use LOD, etc.
    }
    
    // Rest of sync logic...
  }
}
```

---

## Memory Management Strategy

### 1. DisplayObject Lifecycle

**Principle**: Every `new` must have a corresponding `destroy()`

```typescript
class ShapeSynchronizer {
  sync(shapes: Shape[], container: Container): void {
    const currentIds = new Set(shapes.map(s => s.id));
    
    // 1. Clean up deleted shapes
    for (const [id, cached] of this.cache) {
      if (!currentIds.has(id)) {
        // Explicit cleanup
        cached.displayObject.destroy({ children: true, texture: false });
        this.cache.delete(id);
      }
    }
    
    // ... rest of sync
  }
  
  destroy(): void {
    // Clean up all cached objects
    for (const [id, cached] of this.cache) {
      cached.displayObject.destroy({ children: true });
    }
    this.cache.clear();
  }
}
```

### 2. Filter Management

**Problem**: Filters are heavyweight objects that can leak

**Solution**: Use singleton filters or explicit pooling

```typescript
// Option A: Singleton filters (recommended)
class EffectManager {
  private static hoverFilter = new GlowFilter({
    distance: 8,
    outerStrength: 1.5,
    color: 0x60A5FA,
  });
  
  private static selectionFilter = new GlowFilter({
    distance: 10,
    outerStrength: 2,
    color: 0xFFCC15,
  });
  
  applyHover(obj: DisplayObject): void {
    obj.filters = [EffectManager.hoverFilter];
  }
  
  removeHover(obj: DisplayObject): void {
    obj.filters = null; // Don't destroy the shared filter
  }
  
  // Global cleanup (on adapter destroy)
  static cleanup(): void {
    this.hoverFilter.destroy();
    this.selectionFilter.destroy();
  }
}

// Option B: Filter pooling (for dynamic effects)
class FilterPool {
  private pool: GlowFilter[] = [];
  
  acquire(): GlowFilter {
    return this.pool.pop() || new GlowFilter({ /* config */ });
  }
  
  release(filter: GlowFilter): void {
    this.pool.push(filter);
  }
  
  destroy(): void {
    this.pool.forEach(f => f.destroy());
    this.pool = [];
  }
}
```

### 3. Event Listener Cleanup

```typescript
class InteractionManager {
  private eventHandlers = new Map<string, Function>();
  
  constructor(app: Application, store: EditorStore) {
    const stage = app.stage;
    
    // Store references for cleanup
    this.eventHandlers.set('pointerdown', this.handlePointerDown);
    this.eventHandlers.set('pointermove', this.handlePointerMove);
    this.eventHandlers.set('pointerup', this.handlePointerUp);
    
    stage.on('pointerdown', this.handlePointerDown);
    stage.on('pointermove', this.handlePointerMove);
    stage.on('pointerup', this.handlePointerUp);
  }
  
  destroy(): void {
    const stage = this.app.stage;
    
    // Remove all listeners
    for (const [event, handler] of this.eventHandlers) {
      stage.off(event, handler as any);
    }
    this.eventHandlers.clear();
  }
}
```

### 4. PixiAdapter Cleanup Checklist

```typescript
class PixiAdapter {
  destroy(): void {
    // 1. Clean up effects
    EffectManager.cleanup();
    
    // 2. Clean up interactions
    this.interactionManager?.destroy();
    
    // 3. Clean up synchronizer
    this.synchronizer?.destroy();
    
    // 4. Clean up renderers (if they hold state)
    for (const renderer of this.renderers.values()) {
      renderer.destroy?.();
    }
    
    // 5. Destroy PixiJS app (cascades to all children)
    this.app?.destroy(true, {
      children: true,
      texture: true,
      baseTexture: true,
    });
    
    // 6. Clear references
    this.renderersMap.clear();
    this.app = null;
    this.initialized = false;
  }
}
```

---

## Coordinate Transformation (HTML Overlay)

### Problem

Text editing overlay uses HTML `<input>`, which exists in DOM space, while PixiJS renders in Canvas space. Coordinates must be transformed accurately.

### Implementation

```typescript
class CoordinateTransformer {
  constructor(
    private canvasElement: HTMLCanvasElement,
    private pixiApp: Application
  ) {}
  
  /**
   * Convert PixiJS world coordinates to DOM pixel coordinates
   */
  pixiToDOM(pixiX: number, pixiY: number): { x: number; y: number } {
    const canvas = this.canvasElement;
    const rect = canvas.getBoundingClientRect();
    
    // Account for device pixel ratio
    const resolution = this.pixiApp.renderer.resolution;
    
    // PixiJS coordinates are in "world space"
    // Canvas coordinates are in "pixel space"
    const canvasX = pixiX * resolution;
    const canvasY = pixiY * resolution;
    
    // Convert canvas pixels to DOM pixels (accounting for CSS scaling)
    const scaleX = rect.width / canvas.width;
    const scaleY = rect.height / canvas.height;
    
    const domX = rect.left + canvasX * scaleX;
    const domY = rect.top + canvasY * scaleY;
    
    return { x: domX, y: domY };
  }
  
  /**
   * Convert DOM pixel coordinates to PixiJS world coordinates
   */
  domToPixi(domX: number, domY: number): { x: number; y: number } {
    const canvas = this.canvasElement;
    const rect = canvas.getBoundingClientRect();
    const resolution = this.pixiApp.renderer.resolution;
    
    // DOM to canvas space
    const canvasX = ((domX - rect.left) / rect.width) * canvas.width;
    const canvasY = ((domY - rect.top) / rect.height) * canvas.height;
    
    // Canvas to PixiJS world space
    const pixiX = canvasX / resolution;
    const pixiY = canvasY / resolution;
    
    return { x: pixiX, y: pixiY };
  }
  
  /**
   * Position HTML overlay element at PixiJS coordinates
   */
  positionOverlay(
    element: HTMLElement,
    pixiX: number,
    pixiY: number,
    anchor: { x: number; y: number } = { x: 0, y: 0 }
  ): void {
    const domPos = this.pixiToDOM(pixiX, pixiY);
    
    // Apply anchor offset (e.g., center text)
    const offsetX = element.offsetWidth * anchor.x;
    const offsetY = element.offsetHeight * anchor.y;
    
    element.style.position = 'absolute';
    element.style.left = `${domPos.x - offsetX}px`;
    element.style.top = `${domPos.y - offsetY}px`;
  }
}
```

### Usage in TextEditorOverlay

```typescript
function TextEditorOverlay({ textShape, onComplete }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const transformerRef = useRef<CoordinateTransformer | null>(null);
  
  useEffect(() => {
    if (!inputRef.current || !canvasElement || !pixiApp) return;
    
    const transformer = new CoordinateTransformer(canvasElement, pixiApp);
    transformerRef.current = transformer;
    
    // Position overlay at text shape location
    const anchor = { 
      x: textShape.textAlign === 'center' ? 0.5 : textShape.textAlign === 'right' ? 1 : 0,
      y: 0 
    };
    
    transformer.positionOverlay(
      inputRef.current,
      textShape.x,
      textShape.y,
      anchor
    );
    
    inputRef.current.focus();
  }, [textShape, canvasElement, pixiApp]);
  
  return <input ref={inputRef} /* ... */ />;
}
```

### Edge Cases Handled

1. **Device Pixel Ratio**: Retina displays have `devicePixelRatio > 1`
2. **CSS Scaling**: Canvas may be scaled via CSS (width/height attributes vs style)
3. **Scroll Position**: If canvas is in scrollable container (use `getBoundingClientRect()`)
4. **Zoom** (future): Would need to multiply by stage.scale if implemented

---

## Rendering Layer Design

### Renderer Architecture

**Pattern**: Factory + Strategy Pattern

```typescript
interface ShapeRenderer {
  render(shape: Shape, container: Container): DisplayObject;
  update(shape: Shape, displayObject: DisplayObject): void;
  destroy(displayObject: DisplayObject): void;
}

class RendererFactory {
  private renderers = new Map<string, ShapeRenderer>([
    ['rect', new RectRenderer()],
    ['path', new PathRenderer()],
    ['pen-path', new PenPathRenderer()],
    ['text', new TextRenderer()],
  ]);
  
  getRenderer(kind: Shape['kind']): ShapeRenderer {
    return this.renderers.get(kind)!;
  }
}
```

### 1. RectRenderer

```typescript
class RectRenderer implements ShapeRenderer {
  render(shape: RectShape, container: Container): Graphics {
    const graphics = new Graphics();
    this.draw(shape, graphics);
    container.addChild(graphics);
    
    graphics.eventMode = 'static';
    graphics.cursor = 'pointer';
    graphics.label = shape.id; // For event tracking
    
    return graphics;
  }
  
  update(shape: RectShape, graphics: Graphics): void {
    graphics.clear();
    this.draw(shape, graphics);
  }
  
  private draw(shape: RectShape, graphics: Graphics): void {
    const color = this.parseColor(shape.fill);
    const alpha = this.parseAlpha(shape.fill);
    const strokeColor = this.parseColor(shape.stroke);
    
    graphics.rect(shape.x, shape.y, shape.width, shape.height);
    graphics.fill({ color, alpha });
    graphics.stroke({ width: 2, color: strokeColor });
  }
  
  destroy(graphics: Graphics): void {
    graphics.destroy({ children: true });
  }
}
```

### 2. PathRenderer (Boolean Results)

```typescript
class PathRenderer implements ShapeRenderer {
  private draw(shape: PathShape, graphics: Graphics): void {
    // Draw all paths (outer + holes)
    for (const path of shape.paths) {
      this.drawPolygon(graphics, path.outer);
      if (path.holes) {
        for (const hole of path.holes) {
          this.drawPolygon(graphics, hole);
        }
      }
    }
    
    graphics.fill({ 
      color: this.parseColor(shape.fill),
      alpha: this.parseAlpha(shape.fill)
    });
    graphics.stroke({ width: 2, color: this.parseColor(shape.stroke) });
  }
  
  private drawPolygon(graphics: Graphics, points: Point[]): void {
    if (points.length === 0) return;
    
    graphics.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      graphics.lineTo(points[i].x, points[i].y);
    }
    graphics.closePath();
  }
}
```

### 3. PenPathRenderer (Bézier Curves)

```typescript
class PenPathRenderer implements ShapeRenderer {
  private draw(shape: PenPathShape, graphics: Graphics): void {
    const anchors = shape.anchors;
    if (anchors.length === 0) return;
    
    graphics.moveTo(anchors[0].position.x, anchors[0].position.y);
    
    for (let i = 0; i < anchors.length; i++) {
      const current = anchors[i];
      const next = anchors[(i + 1) % anchors.length];
      
      if (current.outHandle && next.inHandle) {
        // Cubic Bézier
        graphics.bezierCurveTo(
          current.outHandle.x, current.outHandle.y,
          next.inHandle.x, next.inHandle.y,
          next.position.x, next.position.y
        );
      } else if (current.outHandle) {
        // Quadratic
        graphics.quadraticCurveTo(
          current.outHandle.x, current.outHandle.y,
          next.position.x, next.position.y
        );
      } else {
        // Line
        graphics.lineTo(next.position.x, next.position.y);
      }
    }
    
    if (shape.closed) {
      graphics.closePath();
    }
    
    graphics.fill({ color: this.parseColor(shape.fill) });
    graphics.stroke({ width: 2, color: this.parseColor(shape.stroke) });
  }
}
```

### 4. TextRenderer

```typescript
class TextRenderer implements ShapeRenderer {
  render(shape: TextShape, container: Container): Text {
    const text = new Text({
      text: shape.content,
      style: {
        fontFamily: shape.fontFamily,
        fontSize: shape.fontSize,
        fontWeight: shape.fontWeight,
        fill: shape.fill,
        align: shape.textAlign,
      }
    });
    
    text.position.set(shape.x, shape.y);
    text.anchor.set(this.getAnchor(shape.textAlign), 0);
    
    text.eventMode = 'static';
    text.cursor = 'text';
    text.label = shape.id;
    
    container.addChild(text);
    return text;
  }
  
  update(shape: TextShape, text: Text): void {
    text.text = shape.content;
    text.position.set(shape.x, shape.y);
    text.style.fontFamily = shape.fontFamily;
    text.style.fontSize = shape.fontSize;
    text.style.fontWeight = shape.fontWeight;
    text.style.fill = shape.fill;
    text.anchor.set(this.getAnchor(shape.textAlign), 0);
  }
  
  private getAnchor(align: TextAlign): number {
    return align === 'center' ? 0.5 : align === 'right' ? 1 : 0;
  }
}
```

---

## Interaction System Design

### Architecture

```typescript
class InteractionManager {
  private dragController: DragController;
  private selectionManager: SelectionManager;
  private hoverManager: HoverManager;
  private toolHandlers: Map<ToolMode, ToolHandler>;
  
  constructor(app: Application, store: EditorStore, rendererMap: Map<string, DisplayObject>) {
    // Initialize sub-managers
    this.dragController = new DragController(store, rendererMap);
    this.selectionManager = new SelectionManager(store, rendererMap);
    this.hoverManager = new HoverManager(rendererMap);
    
    // Initialize tool handlers
    this.toolHandlers = new Map([
      ['select', new SelectToolHandler(store, this.selectionManager, this.dragController)],
      ['rect', new RectToolHandler(store, app.stage)],
      ['pen', new PenToolHandler(store, app.stage)],
      ['text', new TextToolHandler(store, app.stage)],
      ['pan', new PanToolHandler(app.stage)],
    ]);
    
    this.setupStageEvents(app.stage);
  }
  
  private setupStageEvents(stage: Container): void {
    stage.eventMode = 'static';
    stage.hitArea = app.screen;
    
    stage.on('pointerdown', this.handlePointerDown);
    stage.on('pointermove', this.handlePointerMove);
    stage.on('pointerup', this.handlePointerUp);
  }
  
  private handlePointerDown = (e: FederatedPointerEvent) => {
    const tool = this.store.getState().tool;
    this.toolHandlers.get(tool)?.onPointerDown(e);
  };
  
  // ... other event handlers
}
```

### Tool Handler Pattern

```typescript
interface ToolHandler {
  onPointerDown(e: FederatedPointerEvent): void;
  onPointerMove(e: FederatedPointerEvent): void;
  onPointerUp(e: FederatedPointerEvent): void;
  activate(): void;
  cleanup(): void;
}
```

### Key Handlers

**1. SelectToolHandler** - Selection and dragging
**2. RectToolHandler** - Rectangle drawing with preview
**3. PenToolHandler** - Bézier path authoring
**4. TextToolHandler** - Text placement (editing via HTML overlay)
**5. PanToolHandler** - Canvas panning (future)

### Visual Feedback System

```typescript
class HoverManager {
  private currentHoverId: string | null = null;
  private hoverFilter = new GlowFilter({
    distance: 8,
    outerStrength: 1.5,
    color: 0x60A5FA,
  });
  
  update(event: FederatedPointerEvent): void {
    const target = event.target as DisplayObject;
    const hoverId = target?.label as string | undefined;
    
    // Remove old hover effect
    if (this.currentHoverId) {
      const prevObj = this.rendererMap.get(this.currentHoverId);
      if (prevObj) {
        prevObj.filters = null;
      }
    }
    
    // Apply new hover effect
    if (hoverId && this.rendererMap.has(hoverId)) {
      const obj = this.rendererMap.get(hoverId)!;
      const selectedIds = this.store.getState().selectedIds;
      
      // Don't hover on selected objects
      if (!selectedIds.includes(hoverId)) {
        obj.filters = [this.hoverFilter];
        this.currentHoverId = hoverId;
      }
    }
  }
}

class SelectionEffect {
  apply(displayObject: DisplayObject): void {
    if (displayObject instanceof Graphics) {
      displayObject.tint = 0xFFFFFF; // Keep original color
      // Add glow or stroke overlay
    } else if (displayObject instanceof Text) {
      displayObject.style.stroke = { color: 0xFFCC15, width: 2 };
    }
  }
  
  remove(displayObject: DisplayObject): void {
    if (displayObject instanceof Graphics) {
      displayObject.tint = 0xFFFFFF;
    } else if (displayObject instanceof Text) {
      displayObject.style.stroke = undefined;
    }
  }
}
```

---

## Performance Optimization

### 1. Incremental Updates

**Hash-Based Diffing**:
- Only update DisplayObjects when shape data changes
- Fast hash computation (JSON.stringify of render properties)
- O(n) comparison per frame

### 2. Object Pooling (Future Optimization)

```typescript
class ObjectPoolManager {
  private graphicsPool: Graphics[] = [];
  private textPool: Text[] = [];
  
  acquireGraphics(): Graphics {
    return this.graphicsPool.pop() || new Graphics();
  }
  
  releaseGraphics(graphics: Graphics): void {
    graphics.clear();
    graphics.removeFromParent();
    graphics.filters = null;
    this.graphicsPool.push(graphics);
  }
}
```

### 3. Render Culling (Future)

- Don't render offscreen objects
- Use PixiJS Container culling
- Viewport-based visibility checks

### 4. Event Optimization

- Use `eventMode: 'static'` for non-animated objects
- Use `label` property for event tracking (faster than custom data)
- Batch updates within animation frames

---

## Testing Strategy

### Test Layers

#### 1. Adapter Tests

```typescript
describe('PixiAdapter', () => {
  it('should create PixiJS app and mount canvas', async () => {
    const container = document.createElement('div');
    const store = createEditorStore(false);
    const adapter = new PixiAdapter();
    await adapter.init(container, store);
    
    expect(container.querySelector('canvas')).toBeTruthy();
    
    adapter.destroy();
  });
  
  it('should sync shapes from store to PixiJS', () => {
    // Test synchronization logic
  });
  
  it('should only update changed shapes', () => {
    // Test diff algorithm
  });
});
```

#### 2. Renderer Tests

```typescript
describe('RectRenderer', () => {
  it('should render rectangle with correct properties', () => {
    const renderer = new RectRenderer();
    const container = new Container();
    const shape: RectShape = { /* ... */ };
    
    const graphics = renderer.render(shape, container);
    
    expect(graphics).toBeInstanceOf(Graphics);
    expect(graphics.label).toBe(shape.id);
    expect(container.children).toContain(graphics);
  });
  
  it('should update without recreating object', () => {
    // Test update efficiency
  });
});
```

#### 3. Interaction Tests

```typescript
describe('InteractionManager', () => {
  it('should handle shape selection on click', () => {
    // Mock PixiJS events
    // Verify store actions called
  });
  
  it('should start drag on shape mousedown', () => {
    // Test drag flow
  });
});
```

#### 4. Integration Tests (Existing)

**Preserve existing workspace tests**:
- They test Store behavior, which doesn't change
- Minor updates for timing (PixiJS async init)
- Visual regression tests via snapshots

---

## Migration Plan

### Phase Strategy: Complete One-Time Migration

**Timeline**: 1-2 weeks full implementation

### File Structure

```
src/features/editor/
├── pixi/                        # NEW - PixiJS layer
│   ├── adapter/
│   │   ├── PixiAdapter.ts
│   │   ├── ShapeSynchronizer.ts
│   │   ├── InteractionBridge.ts
│   │   └── EffectController.ts
│   ├── renderers/
│   │   ├── RendererFactory.ts
│   │   ├── RectRenderer.ts
│   │   ├── PathRenderer.ts
│   │   ├── PenPathRenderer.ts
│   │   └── TextRenderer.ts
│   ├── interactions/
│   │   ├── InteractionManager.ts
│   │   ├── SelectionManager.ts
│   │   ├── DragController.ts
│   │   ├── HoverManager.ts
│   │   └── tool-handlers/
│   │       ├── ToolHandler.ts (interface)
│   │       ├── SelectToolHandler.ts
│   │       ├── RectToolHandler.ts
│   │       ├── PenToolHandler.ts
│   │       ├── TextToolHandler.ts
│   │       └── PanToolHandler.ts
│   ├── effects/
│   │   ├── HoverEffect.ts
│   │   ├── SelectionEffect.ts
│   │   └── GlowEffect.ts
│   ├── utils/
│   │   ├── ObjectPool.ts
│   │   └── ColorUtils.ts
│   └── hooks/
│       └── usePixiCanvas.ts
├── store/                       # PRESERVED - No changes
├── model/                       # PRESERVED - No changes
├── geometry/                    # PRESERVED - No changes
├── components/                  # MINOR UPDATES
│   ├── workspace.tsx            # Use usePixiCanvas instead of SvgCanvas
│   └── ...                      # Other panels unchanged
├── inspector/                   # PRESERVED - No changes
└── canvas/                      # DELETED - SVG components removed
    └── (all SVG layer files)
```

### Implementation Checklist

```markdown
## Phase 1: Foundation (Days 1-2)
- [ ] Install pixi.js v8 + pixi-filters
- [ ] Create basic PixiAdapter structure
- [ ] Implement usePixiCanvas hook
- [ ] Mount PixiJS canvas in Workspace component
- [ ] Verify canvas renders empty scene

## Phase 2: Basic Rendering (Days 3-4)
- [ ] Implement RendererFactory
- [ ] Implement RectRenderer
- [ ] Implement PathRenderer
- [ ] Implement ShapeSynchronizer (basic version)
- [ ] Verify rectangles and paths render
- [ ] Test shape updates

## Phase 3: Interaction System (Days 5-6)
- [ ] Implement InteractionManager
- [ ] Implement SelectionManager
- [ ] Implement DragController
- [ ] Implement SelectToolHandler
- [ ] Implement RectToolHandler
- [ ] Verify selection and dragging work
- [ ] Verify rectangle drawing works

## Phase 4: Advanced Shapes (Days 7-8)
- [ ] Implement PenPathRenderer
- [ ] Implement TextRenderer
- [ ] Implement PenToolHandler
- [ ] Implement TextToolHandler
- [ ] Verify pen tool works
- [ ] Verify text creation and editing work

## Phase 5: Visual Effects (Days 9-10)
- [ ] Implement HoverManager
- [ ] Implement SelectionEffect
- [ ] Implement HoverEffect with GlowFilter
- [ ] Verify hover and selection feedback
- [ ] Polish visual effects

## Phase 6: Testing & Polish (Days 11-14)
- [ ] Write adapter tests
- [ ] Write renderer tests
- [ ] Write interaction tests
- [ ] Update existing workspace tests
- [ ] Performance testing (100+ shapes)
- [ ] Edge case handling
- [ ] Code review and cleanup
- [ ] Documentation updates
- [ ] Final verification
- [ ] Merge to main
```

### Rollback Strategy

- Keep SVG implementation on separate branch as backup
- Git tags at each phase for easy rollback
- Performance benchmarks to validate improvements

---

## Success Criteria

### Functional Requirements

- ✅ All existing features work identically:
  - Rectangle drawing
  - Pen tool with Bézier editing
  - Text creation and editing
  - Selection and multi-select
  - Drag and drop
  - Boolean operations
  - Undo/redo
  - Inspector controls
  - Platform-specific keyboard shortcuts

### Performance Requirements

- ✅ Smooth rendering with 100+ shapes
- ✅ Drag operations feel instantaneous (<16ms per frame)
- ✅ Boolean operation previews in real-time

### Visual Requirements

- ✅ Hover glow effects on shapes
- ✅ Selection highlighting visible and smooth
- ✅ Drag preview shows real-time feedback
- ✅ No visual regressions from SVG version

### Code Quality Requirements

- ✅ All tests pass (unit + integration)
- ✅ TypeScript strict mode clean
- ✅ No console errors or warnings
- ✅ Code follows existing patterns and conventions

---

## Risks and Mitigations

### Risk 1: PixiJS v8 API Instability

**Likelihood**: Low  
**Impact**: Medium  
**Mitigation**: Use stable v8 release, not beta. Pin exact version in package.json.

### Risk 2: Coordinate System Mismatches

**Likelihood**: Medium  
**Impact**: High  
**Mitigation**: Use same coordinate system (900x600 viewBox). Extensive testing of coordinate transformations.

### Risk 3: Text Editing Overlay Alignment

**Likelihood**: Medium  
**Impact**: Medium  
**Mitigation**: Reuse existing overlay logic. Test on different screen sizes and zoom levels.

### Risk 4: Performance Regressions

**Likelihood**: Low  
**Impact**: High  
**Mitigation**: Benchmark at each phase. Use profiling tools. Add performance tests.

### Risk 5: Testing Complexity

**Likelihood**: Medium  
**Impact**: Medium  
**Mitigation**: Test each layer independently. Keep integration tests minimal. Use mocks for PixiJS when possible.

---

## Future Enhancements (Post-Migration)

1. **Advanced Filters**
   - Drop shadow for 3D effect
   - Blur for preview/draft mode
   - Color adjustment filters

2. **Performance Optimizations**
   - Object pooling
   - Render culling
   - Texture atlases for repeated patterns

3. **New Features Enabled by PixiJS**
   - Pan and zoom with smooth interpolation
   - Minimap/overview panel
   - Material textures (wood grain, metal)
   - Burnt edge effects for laser cut simulation

4. **Animation System**
   - Smooth transitions between states
   - Animated boolean operation previews
   - Particle effects for special actions

---

## Appendices

### A. PixiJS v8 Key API Changes

```typescript
// Application init (now async)
const app = new Application();
await app.init({ width: 900, height: 600 });

// Graphics API (simplified)
graphics.rect(x, y, w, h);
graphics.fill(0xFF0000);  // or { color: 0xFF0000, alpha: 0.5 }
graphics.stroke({ width: 2, color: 0x000000 });

// Text API
const text = new Text({
  text: 'Hello',
  style: { fontSize: 24, fill: 0xFFFFFF }
});

// Event mode
container.eventMode = 'static';  // 'none' | 'passive' | 'auto' | 'static' | 'dynamic'

// Filters
displayObject.filters = [new GlowFilter()];  // or null to remove
```

### B. Code Mapping: SVG → PixiJS

| SVG Component | PixiJS Equivalent | Notes |
|---------------|-------------------|-------|
| `<svg>` | `Application.stage` | Root container |
| `<rect>` | `Graphics.rect()` | Filled/stroked rectangle |
| `<path>` | `Graphics.lineTo/bezierCurveTo` | Complex paths |
| `<text>` | `Text` | Typography |
| `<g>` | `Container` | Grouping |
| CSS transforms | `displayObject.position/rotation/scale` | Affine transforms |
| CSS filters | `displayObject.filters` | WebGL filters |
| event listeners | `displayObject.on('pointerdown', ...)` | Unified pointer events |

### C. Preserved Components

These files require **no changes**:

- `src/features/editor/store/*` - Zustand store
- `src/features/editor/model/*` - Type definitions
- `src/features/editor/geometry/*` - Boolean operations
- `src/features/editor/inspector/*` - UI panels
- `src/features/editor/components/top-toolbar.tsx` - Toolbar
- `src/features/editor/components/left-panel.tsx` - Objects list
- `src/features/editor/components/right-panel.tsx` - Inspector panel
- `src/features/editor/canvas/text-editor-overlay.tsx` - HTML text editing

### D. Troubleshooting Guide

#### Problem: Black/Blank Canvas

**Symptoms**: Canvas renders but shows nothing

**Possible Causes**:
1. **Async init race condition** - Shapes synced before PixiJS ready
   - **Check**: Is `adapterRef.current` null in sync effects?
   - **Fix**: Add null check: `if (!adapterRef.current) return;`

2. **Stage not set up** - Background color wrong or stage not visible
   - **Check**: Inspect `app.stage.children` in console
   - **Fix**: Ensure `background: 0x111827` in init config

3. **Container size zero** - Canvas has no dimensions
   - **Check**: Inspect canvas element dimensions in DevTools
   - **Fix**: Ensure parent div has explicit width/height

4. **Shapes outside viewport** - Coordinates beyond visible area
   - **Check**: Log shape coordinates, compare to canvas size (900x600)
   - **Fix**: Adjust shape positions or add pan/zoom

**Debug Steps**:
```typescript
// In browser console:
window.pixiApp = app; // Expose app globally during dev

// Then check:
console.log(window.pixiApp.stage.children); // Should have shapes
console.log(window.pixiApp.renderer.width, window.pixiApp.renderer.height);
```

#### Problem: Events Not Working

**Symptoms**: Can't click, drag, or interact with shapes

**Possible Causes**:
1. **eventMode not set** - DisplayObjects need explicit interaction
   - **Check**: `graphics.eventMode` should be `'static'`
   - **Fix**: Set in renderer: `graphics.eventMode = 'static';`

2. **Stage hitArea not set** - Stage doesn't capture events
   - **Check**: `stage.hitArea` should equal `app.screen`
   - **Fix**: In InteractionManager: `stage.hitArea = app.screen;`

3. **Overlapping HTML overlay** - HTML layer blocks pointer events
   - **Check**: Inspect z-index of overlay elements
   - **Fix**: Set `pointer-events: none` on overlay container

4. **Event handler not bound** - `this` context lost in arrow functions
   - **Check**: Use arrow functions or explicit `.bind(this)`
   - **Fix**: `stage.on('pointerdown', this.handlePointerDown);`

**Debug Steps**:
```typescript
// Add logging in InteractionManager
private handlePointerDown = (e: FederatedPointerEvent) => {
  console.log('Pointer down:', e.target, e.global);
  // Should log target shape when clicking
};
```

#### Problem: Performance Issues / Lag

**Symptoms**: Dragging is slow, UI stutters, high CPU usage

**Possible Causes**:
1. **Too many re-renders** - Every Store change triggers full sync
   - **Check**: Log `syncShapes()` calls, should be infrequent
   - **Fix**: Optimize Zustand selectors, use shallow equality

2. **Inefficient diff algorithm** - JSON.stringify is slow
   - **Check**: Profile with Chrome DevTools
   - **Fix**: Use custom hash function or dirty flags

3. **Filter overhead** - Too many GlowFilters active
   - **Check**: Count filters in `app.stage` tree
   - **Fix**: Use singleton filters, remove filters when not hovering

4. **No object pooling** - Creating new Graphics every update
   - **Check**: Profile memory allocations
   - **Fix**: Implement object pool for Graphics/Text

**Debug Steps**:
```typescript
// Add performance logging
const start = performance.now();
adapter.syncShapes(shapes);
const end = performance.now();
if (end - start > 16) {
  console.warn(`Slow sync: ${end - start}ms`);
}
```

#### Problem: Text Overlay Misaligned

**Symptoms**: HTML input appears at wrong position

**Possible Causes**:
1. **Coordinate transformation incorrect** - Not accounting for scaling
   - **Check**: Log `pixiToDOM()` output vs actual DOM position
   - **Fix**: Verify `devicePixelRatio` and CSS scaling logic

2. **Anchor point mismatch** - PixiJS anchor vs DOM positioning
   - **Check**: Compare PixiJS Text anchor to overlay offset
   - **Fix**: Apply same anchor logic to overlay positioning

3. **Scroll position not accounted** - Page/container scrolled
   - **Check**: `getBoundingClientRect()` includes scroll offset
   - **Fix**: Use `getBoundingClientRect()` instead of `offsetLeft/Top`

4. **Timing issue** - Overlay positioned before canvas fully mounted
   - **Check**: Use `useLayoutEffect` instead of `useEffect`
   - **Fix**: Delay positioning until canvas rect available

**Debug Steps**:
```typescript
// Visualize overlay bounds
overlayElement.style.border = '2px solid red';
overlayElement.style.outline = '2px solid blue';
// Red should match PixiJS text position exactly
```

#### Problem: Memory Leaks

**Symptoms**: Tab memory grows over time, eventual crash

**Possible Causes**:
1. **DisplayObjects not destroyed** - Old shapes accumulate
   - **Check**: Monitor `app.stage.children.length` over time
   - **Fix**: Call `.destroy({ children: true })` on removal

2. **Event listeners not removed** - Stage listeners persist
   - **Check**: Use Chrome Memory Profiler (Detached DOM nodes)
   - **Fix**: Call `stage.off()` in cleanup

3. **Filters not cleaned up** - GlowFilter instances leak
   - **Check**: Profile filter allocations
   - **Fix**: Use singleton filters or explicit `.destroy()`

4. **Circular references** - Adapter holds Store, Store holds Adapter
   - **Check**: Use WeakMap or explicit cleanup
   - **Fix**: Break references in `destroy()` method

**Debug Steps**:
```typescript
// Monitor memory over time
setInterval(() => {
  console.log('Stage children:', app.stage.children.length);
  console.log('Cache size:', synchronizer.cache.size);
}, 5000);
```

#### Problem: TypeScript Errors After Installation

**Symptoms**: Type errors with PixiJS imports

**Possible Causes**:
1. **Wrong PixiJS version** - v7 types vs v8 API
   - **Check**: `package.json` should have `"pixi.js": "^8.0.0"`
   - **Fix**: `bun remove pixi.js && bun add pixi.js@^8.0.0`

2. **Missing @types** - Old @types/pixi.js conflicts
   - **Check**: Should NOT have `@types/pixi.js` (v8 has built-in types)
   - **Fix**: `bun remove @types/pixi.js`

3. **Module resolution** - Import path incorrect
   - **Check**: Use `import { Application } from 'pixi.js'` (not `@pixi/app`)
   - **Fix**: Update imports to use package entry point

**Debug Steps**:
```bash
# Check installed version
bun list pixi.js

# Verify types
npx tsc --showConfig | grep "types"
```

---

## Conclusion

This design provides a robust, performant, and maintainable architecture for migrating to PixiJS v8. The layered hybrid approach balances the benefits of React's development experience with PixiJS's rendering performance, while preserving all existing functionality and enabling future enhancements.

The complete one-time migration strategy ensures architectural consistency and allows for thorough testing at each phase. With clear success criteria and risk mitigations, this migration sets the foundation for advanced visual features and improved user experience.

### Design Revisions (Post-Review)

This document was reviewed and revised to address:

1. **React 18 Concurrent Mode Safety**: Added proper cleanup guards for async initialization to prevent race conditions
2. **Error Handling & Fallback Strategy**: Added comprehensive error handling for initialization failures, renderer errors, and event handler exceptions, including Canvas2D fallback and React Error Boundaries
3. **Memory Management Strategy**: Added explicit lifecycle management for DisplayObjects, filters, and event listeners with cleanup checklists
4. **Coordinate Transformation**: Added detailed implementation of PixiJS-to-DOM coordinate transformation for HTML overlay positioning, handling device pixel ratio, CSS scaling, and scroll offsets
5. **Troubleshooting Guide**: Added comprehensive debugging guide for common issues (black canvas, events not working, performance, memory leaks, TypeScript errors)

These additions ensure production-readiness and developer confidence during implementation.
