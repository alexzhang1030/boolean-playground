# 布尔运算算法原理

本文档详细说明 Boolean Playground 中使用的布尔运算算法及其实现原理。

---

## 概述

**使用的库**: `polygon-clipping` v0.15.7  
**核心算法**: Martinez-Rueda-Feito Polygon Clipping Algorithm  
**时间复杂度**: `O((n+k)*log(n))`，其中 `n` 是所有多边形边的总数，`k` 是边交点的数量

---

## 1. Martinez-Rueda-Feito 算法

### 1.1 算法概述

Martinez-Rueda-Feito 算法是一种基于 **扫描线 (Sweep Line)** 的多边形裁剪算法，用于计算两个或多个多边形的布尔运算结果。

**核心思想**:
1. 将所有多边形的边视为线段事件
2. 从左到右扫描所有事件点
3. 维护一个扫描线与多边形边的交点状态
4. 根据交点和边的关系，构建结果多边形

### 1.2 算法步骤

#### Step 1: 事件点收集
收集所有多边形边的端点和交点，按 x 坐标排序（x 相同则按 y 排序）。

#### Step 2: 扫描线处理
使用平衡二叉树（通常是红黑树或 AVL 树）维护扫描线与当前活跃边的交点。

**数据结构**:
```
Event Queue (优先队列):
  - 按 (x, y) 排序的事件点
  - 事件类型: LEFT (边的左端点), RIGHT (边的右端点), INTERSECTION (交点)

Status Structure (平衡树):
  - 扫描线当前穿过的边
  - 按 y 坐标排序
```

#### Step 3: 事件处理规则

**LEFT 事件 (边的左端点)**:
1. 将边插入状态结构
2. 检查与相邻边是否有交点
3. 如有交点，加入事件队列

**RIGHT 事件 (边的右端点)**:
1. 从状态结构移除边
2. 检查相邻边是否产生新交点
3. 如有，加入事件队列

**INTERSECTION 事件 (交点)**:
1. 交换状态结构中两条边的顺序
2. 检查新相邻关系是否产生交点
3. 标记交点为结果多边形的顶点

#### Step 4: 结果多边形构建

根据布尔运算类型，决定哪些边和交点应该保留：

**Union (并集)**:
- 保留外部边界
- 丢弃内部重叠部分

**Intersection (交集)**:
- 只保留重叠部分的边界

**Difference (差集)**:
- 保留第一个多边形外部且第二个多边形外部的部分

**XOR (对称差)**:
- 保留不重叠的部分
- 丢弃重叠的部分

### 1.3 边的分类

算法通过 **winding number (环绕数)** 判断边的内外关系：

```
Winding Number = 0: 外部
Winding Number ≠ 0: 内部
```

**Non-zero Rule (非零规则)**:
- 从任意点向外发射射线
- 顺时针穿过边 +1
- 逆时针穿过边 -1
- 最终和为 0 则点在外部，否则在内部

---

## 2. 实现细节

### 2.1 数据格式转换

**输入格式** (GeoJSON MultiPolygon):
```typescript
type MultiPolygon = number[][][][];
// [
//   [ // Polygon 1
//     [[x1, y1], [x2, y2], ...],  // Outer ring
//     [[x1, y1], [x2, y2], ...],  // Hole 1 (optional)
//   ],
//   [ // Polygon 2
//     ...
//   ]
// ]
```

**我们的转换**:
```typescript
// 矩形 → MultiPolygon
function rectToMultiPolygon(rect: RectInput): number[][][][] {
  const { x, y, width, height } = rect;
  return [
    [
      [
        [x, y],
        [x + width, y],
        [x + width, y + height],
        [x, y + height],
        [x, y], // 闭合
      ],
    ],
  ];
}

// 路径 (带孔洞) → MultiPolygon
function pathsToMultiPolygon(paths: PolygonPath[]): number[][][][] {
  return paths.map((path) => [
    path.outer.map((p) => [p.x, p.y]), // Outer
    ...(path.holes ?? []).map((hole) => hole.map((p) => [p.x, p.y])), // Holes
  ]);
}
```

### 2.2 布尔运算实现

**Union (并集)**:
```typescript
export function unionPaths(paths: PolygonPath[][]): PolygonPath[] {
  const inputs = paths.map(pathsToMultiPolygon);
  const result = polygonClipping.union(inputs[0], ...inputs.slice(1));
  return normalizeMultiPolygon(result);
}
```

**Subtract (差集)**:
```typescript
export function applyBooleanToPaths(
  type: 'subtract',
  operands: PolygonPath[][]
): PolygonPath[] {
  const [base, ...rest] = operands.map(pathsToMultiPolygon);
  const subtractors = polygonClipping.union(...rest); // 先合并所有减数
  const result = polygonClipping.difference(base, subtractors);
  return normalizeMultiPolygon(result);
}
```

**Intersect (交集)**:
```typescript
export function intersectRectangles(rects: RectInput[]): PolygonPath[] {
  const [first, ...rest] = rects.map(rectToMultiPolygon);
  const result = polygonClipping.intersection(first, ...rest);
  return normalizeMultiPolygon(result);
}
```

**XOR (对称差)**:
```typescript
export function xorRectangles(rects: RectInput[]): PolygonPath[] {
  const [first, ...rest] = rects.map(rectToMultiPolygon);
  const result = polygonClipping.xor(first, ...rest);
  return normalizeMultiPolygon(result);
}
```

### 2.3 结果归一化

`polygon-clipping` 返回的结果需要转回我们的格式：

```typescript
function normalizeMultiPolygon(multi: number[][][][]): PolygonPath[] {
  return multi.map((polygon) => {
    const [outerRing, ...holeRings] = polygon;
    return {
      outer: outerRing.map(([x, y]) => ({ x, y })),
      holes: holeRings.length > 0
        ? holeRings.map((hole) => hole.map(([x, y]) => ({ x, y })))
        : undefined,
    };
  });
}
```

---

## 3. 性能特性

### 3.1 时间复杂度分析

**总体**: `O((n+k)*log(n))`

其中：
- `n`: 所有多边形边的总数
- `k`: 边交点的数量
- `log(n)`: 平衡树操作复杂度

**具体步骤**:
- 事件排序: `O(n*log(n))`
- 扫描线处理: `O((n+k)*log(n))`
- 结果构建: `O(n+k)`

### 3.2 空间复杂度

**空间**: `O(n+k)`

**主要存储**:
- 事件队列: `O(n+k)`
- 状态结构: `O(n)` (最坏情况)
- 结果多边形: `O(n+k)`

### 3.3 最坏情况

**病理情况**:
- 所有边两两相交: `k = O(n²)`
- 总复杂度退化为: `O(n²*log(n))`

**典型情况**:
- 普通图形: `k = O(n)`
- 实际复杂度: `O(n*log(n))`

---

## 4. 特殊情况处理

### 4.1 自相交多边形

算法使用 **Non-zero Rule** 处理自相交：
- 自相交点作为交点事件处理
- 根据 winding number 决定内外

### 4.2 共边处理

**重叠边**:
- 检测共线且重叠的边
- 合并为单条边
- 避免重复计算

**共点处理**:
- 多条边共享端点
- 按角度排序处理
- 确保拓扑正确性

### 4.3 浮点精度

**问题**:
- 浮点运算误差导致交点计算不准确
- 可能产生极小的缝隙或重叠

**解决方案**:
```typescript
// polygon-clipping 内部使用
const EPSILON = 1e-10;

function arePointsEqual(a: Point, b: Point): boolean {
  return Math.abs(a.x - b.x) < EPSILON && Math.abs(a.y - b.y) < EPSILON;
}
```

**环境变量**:
```bash
POLYGON_CLIPPING_MAX_QUEUE_SIZE=1000000
POLYGON_CLIPPING_MAX_SWEEPLINE_SEGMENTS=1000000
```
防止无限循环（通常由浮点误差导致）

---

## 5. 应用示例

### 5.1 矩形并集

```typescript
const rect1 = { x: 0, y: 0, width: 100, height: 100 };
const rect2 = { x: 50, y: 50, width: 100, height: 100 };

const result = unionRectangles([rect1, rect2]);
// 结果: 一个 L 形多边形
```

**过程**:
1. 转换为 MultiPolygon
2. 找到 4 个交点 (50,50), (100,50), (100,100), (50,100)
3. 构建外轮廓: [(0,0), (100,0), (100,50), (150,50), (150,150), (50,150), (50,100), (0,100)]

### 5.2 带孔洞的差集

```typescript
const outer = { x: 0, y: 0, width: 200, height: 200 };
const hole = { x: 50, y: 50, width: 100, height: 100 };

const result = subtractRectangles(outer, [hole]);
// 结果: 外矩形 + 内孔洞
```

**结果格式**:
```typescript
{
  outer: [(0,0), (200,0), (200,200), (0,200)],
  holes: [
    [(50,50), (150,50), (150,150), (50,150)]
  ]
}
```

---

## 6. 优缺点分析

### 6.1 优点

✅ **精确性**: 处理任意复杂多边形，包括自相交、孔洞  
✅ **高效性**: 对数时间复杂度，适合中等规模数据  
✅ **健壮性**: 处理边界情况和浮点误差  
✅ **通用性**: 支持所有标准布尔运算

### 6.2 缺点

⚠️ **空间开销**: 需要额外存储事件队列和状态结构  
⚠️ **实现复杂**: 算法逻辑复杂，边界情况多  
⚠️ **浮点误差**: 仍然存在精度问题，需要阈值调整  
⚠️ **最坏情况**: 病理输入可能导致性能退化

---

## 7. 参考资料

### 论文
- **原始论文**: Martinez, F., Rueda, A. J., & Feito, F. R. (2009). "A new algorithm for computing Boolean operations on polygons." *Computers & Geosciences, 35*(6), 1177-1185.

### 实现
- **polygon-clipping**: https://github.com/mfogel/polygon-clipping
- **seidel**: https://github.com/w8r/seidel (作者贡献)

### 相关算法
- **Greiner-Hormann**: 更简单但不支持自相交
- **Weiler-Atherton**: 支持凹多边形但复杂度更高
- **Vatti**: 支持多边形裁剪，但实现复杂

### 可视化工具
- **GeoJSON.io**: https://geojson.io/ (测试 GeoJSON 数据)
- **Turf.js**: https://turfjs.org/ (地理空间计算库)

---

## 8. 测试用例

项目中的测试覆盖：

```typescript
// src/features/editor/geometry/boolean-ops.test.ts

✓ converts a rect to a polygon path
✓ unions rectangles into a larger area
✓ subtracts overlapping rectangles
✓ intersects rectangles
✓ xors rectangles into two disjoint regions
```

**测试数据**:
- 简单重叠矩形
- 完全包含关系
- 部分相交
- 多个操作数
- 带孔洞的结果

---

## 总结

Martinez-Rueda-Feito 算法通过扫描线和平衡树的组合，实现了高效且健壮的多边形布尔运算。`polygon-clipping` 库提供了生产级的实现，我们通过简单的数据格式转换即可使用。

**关键点**:
1. **扫描线算法** - 按 x 坐标顺序处理事件
2. **平衡树** - 维护活跃边的 y 排序
3. **交点检测** - 动态计算相邻边交点
4. **Winding Number** - 判断边的内外关系
5. **结果构建** - 根据布尔类型过滤边

这种方法在我们的应用场景（矩形和简单多边形）下性能优异，能够流畅处理数十个形状的复杂布尔运算。
