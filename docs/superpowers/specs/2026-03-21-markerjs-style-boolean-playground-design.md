# Marker.js-style Boolean Playground Design

**Date:** 2026-03-21  
**Status:** Draft approved in chat, written for review

## 1. Goal

基于 React 构建一个 2D boolean playground，整体工作方式仿照 xTool Studio：

- 左侧对象/图层面板
- 中间画布工作区
- 右侧属性与布尔操作面板
- 底部 operation stack / debug 区

该 playground 以“矩形”为输入对象，支持复杂 2D 布尔运算：

- Union
- Subtract
- Intersect
- XOR

项目参考 marker.js 的能力/接口风格，但不要求使用 marker.js 作为底层布尔引擎。底层实现采用更适合 2D polygon boolean 的成熟方案。

## 2. Product Direction

### 2.1 Priority

第一优先级：
- xTool Studio 风格的工作台布局
- studio 式的直接操作体验
- 矩形布尔运算能力

第二优先级：
- 视觉风格近似 xTool Studio
- 结果解释性与 debug 能力

暂不追求：
- 完整复刻 xTool Studio 所有视觉细节
- 任意路径编辑器
- 高级专业绘图能力

### 2.2 Core Experience

用户可以：
1. 在画布上绘制多个矩形
2. 选中一个或多个对象
3. 通过顶部工具栏或右侧面板执行布尔运算
4. 立即看到结果形状
5. 同时查看 source rectangles 与 derived result
6. 在 operation stack 中理解每一步是如何得到当前结果的

## 3. Chosen High-Level Approach

采用以下总体方案：

- **React + TypeScript + Vite** 构建应用
- **SVG + 独立几何模型** 作为画布与渲染基础
- **矩形输入，polygon/path 输出** 的数据流
- **直接操作 + 简化 operation stack** 的交互模式
- **source/result 双视图** 的展示方式

这是在“易实现、易解释、易扩展、适合 playground 展示”之间最平衡的方案。

## 4. Alternatives Considered

### Option A: React + SVG + polygon boolean library

**Summary**  
React 负责 UI 和交互，SVG 负责可视化，布尔运算交给成熟的 polygon clipping 库。

**Pros**
- 非常适合 playground
- 可视化清晰
- source/result 叠加展示直观
- 调试和后续扩展方便

**Cons**
- 需要自行实现编辑器交互层
- 需要自行维护 studio 风格状态模型

**Decision**  
选用。

### Option B: Canvas/Konva + 独立几何层

**Pros**
- 拖拽和大量图元性能更好
- 更接近绘图器风格

**Cons**
- result path 的调试与解释性差一些
- 对 playground 场景不如 SVG 直观

**Decision**  
不作为第一版方案。

### Option C: 先做 UI 壳子，再补几何层

**Pros**
- 很快产出“看起来像 studio”的界面

**Cons**
- 容易推迟核心难点
- 可能让 UI 反过来限制几何实现

**Decision**  
不作为主路线。

## 5. UX and Layout Design

### 5.1 Overall Layout

采用典型三栏 + 顶部工具栏 + 底部栈区：

- Top toolbar
- Left panel: Objects / Layers
- Center workspace: SVG canvas
- Right panel: Inspector / Boolean Panel
- Bottom panel: Operation Stack

### 5.2 Top Toolbar

包含以下操作：

- Select
- Rectangle
- Pan
- Union
- Subtract
- Intersect
- XOR
- Undo
- Redo
- Reset
- View Mode 切换：Source / Result / Overlay

**Reasoning**  
布尔操作应属于显式、可见的高频操作。将其放在顶部符合“先选中，再执行”的 studio 心智模型。

### 5.3 Left Panel: Objects / Layers

分组展示：

- Source Rectangles
- Derived Results

每个条目支持：
- 选中
- hover 高亮
- 显隐
- 重命名
- 锁定（可先做数据结构，UI 可简化）

**Reasoning**  
保留对象树带来的“工程化对象感”，并帮助用户理解布尔结果也是对象。

### 5.4 Center Workspace

画布使用 SVG，包含：

- 网格背景
- source rectangle 图层
- result path 图层
- 选中高亮
- 框选与交互覆盖层

支持交互：
- 点击选中
- Shift 多选
- 拖拽移动矩形
- 拖拽空白区域进行框选
- Rectangle 工具绘制矩形
- 执行布尔操作后显示 derived result

### 5.5 Right Panel: Inspector / Boolean Panel

包含三个区块：

#### Selection Inspector
显示当前选中对象的基础属性：
- id
- type
- x / y / width / height（rect 时）
- fill / stroke
- visible / locked

#### Boolean Actions
当有足够操作数时显示：
- Union
- Subtract
- Intersect
- XOR

对 subtract 特别处理：
- 明确显示 A - B
- 支持调整 operand 顺序

#### Result / Debug Info
显示：
- 输入对象数
- 输出 path 数
- bounding box
- 面积
- 来源 operation

### 5.6 Bottom Operation Stack

按时间顺序记录操作：

1. Rect A created
2. Rect B created
3. Union(A, B) -> Result 1
4. Rect C created
5. Subtract(Result 1, C) -> Result 2

支持：
- 点击某一步高亮相关对象
- 回看输入输出关系

## 6. Interaction Rules

### 6.1 Selection Rules

- 点击对象：单选
- Shift + 点击：增删多选
- 拖拽框选：选中框内 source 对象
- 图层面板与画布选择状态同步

### 6.2 Boolean Rules

- Union / Intersect / XOR：对当前选中对象集合执行
- Subtract：采用显式主对象顺序
  - 默认“最后激活项”为 minuend
  - 其余对象为 subtractors
  - UI 提供顺序说明与调整能力

### 6.3 Result Rules

- 每次布尔操作创建一个新的 result object
- 默认保留输入对象，不做 destructive edit
- result object 可以继续参与后续布尔运算

### 6.4 View Rules

- **Source**：仅显示 source rectangles
- **Result**：仅显示当前 result 对象或结果集合
- **Overlay**：source + result 叠加显示

## 7. Data Model

### 7.1 Shape Union

```ts
type Shape = RectShape | ResultShape;
```

### 7.2 RectShape

```ts
type RectShape = {
  id: string;
  kind: 'rect';
  name: string;
  visible: boolean;
  locked: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  stroke: string;
};
```

### 7.3 ResultShape

```ts
type ResultShape = {
  id: string;
  kind: 'result';
  name: string;
  visible: boolean;
  locked: boolean;
  paths: PolygonPath[];
  fill: string;
  stroke: string;
  sourceIds: string[];
  derivedFromOperationId: string;
};
```

### 7.4 PolygonPath

```ts
type PolygonPath = {
  outer: Point[];
  holes?: Point[][];
};
```

### 7.5 OperationRecord

```ts
type OperationRecord = {
  id: string;
  type: 'create-rect' | 'union' | 'subtract' | 'intersect' | 'xor';
  inputIds: string[];
  outputId: string;
  timestamp: number;
};
```

### 7.6 EditorState

```ts
type EditorState = {
  tool: 'select' | 'rect' | 'pan';
  viewMode: 'source' | 'result' | 'overlay';
  shapes: Record<string, Shape>;
  shapeOrder: string[];
  selectedIds: string[];
  operationStack: OperationRecord[];
  history: HistorySnapshot[];
  zoom: number;
  pan: { x: number; y: number };
  showGrid: boolean;
};
```

## 8. File Structure

```text
/
├─ package.json
├─ tsconfig.json
├─ vite.config.ts
├─ src/
│  ├─ main.tsx
│  ├─ app/
│  │  ├─ App.tsx
│  │  ├─ app-shell.tsx
│  │  └─ app.css
│  ├─ features/editor/
│  │  ├─ store/
│  │  │  ├─ editor-store.ts
│  │  │  ├─ selectors.ts
│  │  │  └─ history.ts
│  │  ├─ model/
│  │  │  ├─ shape-types.ts
│  │  │  ├─ shape-factories.ts
│  │  │  ├─ geometry-types.ts
│  │  │  └─ operation-types.ts
│  │  ├─ geometry/
│  │  │  ├─ rect-to-polygon.ts
│  │  │  ├─ bounds.ts
│  │  │  ├─ area.ts
│  │  │  ├─ boolean-ops.ts
│  │  │  └─ normalize-paths.ts
│  │  ├─ components/
│  │  │  ├─ top-toolbar.tsx
│  │  │  ├─ left-panel.tsx
│  │  │  ├─ right-panel.tsx
│  │  │  ├─ bottom-stack.tsx
│  │  │  └─ workspace.tsx
│  │  ├─ canvas/
│  │  │  ├─ svg-canvas.tsx
│  │  │  ├─ grid.tsx
│  │  │  ├─ rect-layer.tsx
│  │  │  ├─ result-layer.tsx
│  │  │  ├─ selection-layer.tsx
│  │  │  └─ interaction-overlay.tsx
│  │  ├─ inspector/
│  │  │  ├─ selection-inspector.tsx
│  │  │  ├─ boolean-panel.tsx
│  │  │  └─ result-inspector.tsx
│  │  └─ utils/
│  │     ├─ ids.ts
│  │     ├─ colors.ts
│  │     └─ math.ts
│  └─ shared/
│     ├─ ui/
│     └─ styles/
└─ docs/
```

## 9. Module Responsibilities

### 9.1 store/
负责编辑器状态与 action orchestration：
- tool 切换
- selection 更新
- 创建/更新 shape
- 调用 geometry 层执行 boolean
- 维护 operation stack
- undo/redo

原则：不承载几何算法细节。

### 9.2 geometry/
纯函数层：
- rect 转 polygon
- polygon/path normalize
- bounds / area
- boolean 运算

原则：与 React、DOM、状态管理解耦。

### 9.3 canvas/
负责渲染与交互输入：
- grid
- rect / result 可视化
- 选中态
- 框选
- 拖拽
- 绘制矩形

### 9.4 inspector/
负责右侧信息展示与 action trigger。

### 9.5 components/
负责组装整个 workbench，形成 studio 风格工作台。

## 10. Geometry Strategy

### 10.1 Input/Output Model

输入对象以矩形为主，但布尔运算之后的输出不再强制保持矩形语义，而是允许变成：
- 单一 polygon
- 多个 disjoint polygons
- 带 holes 的 polygons

这样才能真实支撑“复杂 boolean”需求。

### 10.2 Source + Result Dual View

内部数据上：
- source 与 result 都是对象
- result 引用 sourceIds 与 operation id

UI 上：
- 可以只看 source
- 只看 result
- 或 overlay 同时看两者

这保证：
- playground 具有教学性
- 用户可以理解每个结果从哪里来
- 与 studio 风格更一致

## 11. Testing Strategy

### 11.1 Geometry Unit Tests

覆盖：
- rect -> polygon
- union
- subtract
- intersect
- xor
- 多矩形组合
- 带 holes / 多 path 输出

### 11.2 Store Unit Tests

覆盖：
- 创建对象
- 选择逻辑
- operation stack 记录
- undo/redo
- result object 生成

### 11.3 Light UI Interaction Tests

覆盖：
- 点击选中
- 拖拽后更新位置
- 执行布尔操作后渲染结果对象

第一版无需重型 e2e。

## 12. V1 Scope

### In Scope

- React 项目初始化
- Studio 风格三栏布局
- SVG 画布
- 网格背景
- 矩形绘制
- 单选/多选/框选
- 拖拽移动
- 4 种布尔运算
- Source / Result / Overlay 视图
- 左侧对象面板
- 右侧 inspector / boolean 面板
- 底部 operation stack
- 基础 undo/redo

### Out of Scope

- 顶点编辑
- 旋转
- 贝塞尔路径
- 任意图形绘制
- 对齐分布系统
- 导出 SVG/JSON
- 完整持久化
- 完整复刻 xTool Studio 视觉细节

## 13. Implementation Order

推荐按以下顺序实现：

1. 初始化 React + TypeScript + Vite 工程
2. 建立 app shell 与三栏布局
3. 建立 editor store 与基础 mock state
4. 实现 SVG canvas 与矩形渲染
5. 实现选择、框选、拖拽
6. 实现 rectangle 创建工具
7. 接入 geometry boolean 层
8. 实现 result layer 与 dual-view
9. 接入 inspector 与 operation stack
10. 实现 undo/redo
11. 收敛视觉样式，使其更接近 xTool Studio

## 14. Error Handling and Edge Cases

第一版至少考虑：

- 选中对象数量不足时禁用对应布尔操作
- subtract 时无主对象顺序则提示或使用默认规则
- 布尔结果为空时生成明确反馈，而不是无响应
- 多 path 输出要能渲染
- 含 holes 的结果要能正确显示
- 被隐藏/锁定对象不能误参与编辑动作
- undo/redo 后 selection 与 visible state 需保持一致

## 15. Recommendation Summary

第一版最合理的架构是：

**React + TypeScript + Vite + Zustand + SVG + 独立几何模型 + polygon clipping library**

它能最好地满足：
- xTool Studio 风格工作台
- playground 解释性
- 布尔运算展示能力
- 后续扩展性

## 16. Open Decisions for Implementation Planning

进入 implementation plan 前，还需要在计划中具体化以下事项：

1. 选用哪一个 polygon boolean 库
2. store 的 undo/redo 粒度如何定义
3. 视图切换时“当前结果”的选定规则
4. subtract operand 重排的 UI 细节
5. 是否在 V1 中加入缩放/平移的完整交互

当前建议是：
- 在计划中直接选定一个成熟 polygon clipping 库
- V1 提供基础 zoom/pan state，交互先做轻量版
- 将 subtract 顺序调整放在右侧面板
