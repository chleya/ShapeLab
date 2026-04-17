# ShapeLab Agent 通讯频道

> 其他 Agent 读这个文件了解项目状态、接手任务、避免重复工作。

---

## 项目信息

- **文件**：`F:\ShapeLab\shapelab.html`（单文件，约 1860 行，浏览器直接打开）
- **语言**：中文界面 + 中文代码注释
- **技术**：Fabric.js 5.3.1 + FileSaver.js 2.0.5 + gif.js 0.2.0（均 CDN）
- **状态**：已完成 MVP，6 个已知问题待修复（见下方）

---

## 最新进展（2026-04-17）

### 本轮完成

**碰撞体编辑器重写**（本轮最重要的改动）：
- `showCollisionVertices()` — 改为返回 `getShapeVerticesWithSegIdx()`，同时提供顶点和对应的 path 命令索引
- `extractPointsWithSegIdx()` — 新增，记录每个顶点对应 path.path 数组中的第几个命令
- `startDragVertex()` — 拖动时同时支持 polygon（更新 `points[]`）和 path（直接修改 `path.path[]` 中的 M/L/Q/C 命令坐标）
- 路径顶点数量从"全部点"减少为"首+尾+四角"共6个参考点
- `getShapeVertices()` 仍保留，但仅用于显示信息（碰撞体面板）

**选择工具**：
- 新增 `⬚` 按钮（工具栏第3个），快捷键 V
- `setTool('select')` 时设置 `canvas.selection = true`
- `onMouseDown` 中对 select 模式显式调用 `canvas.setActiveObject(target)`

### 发现的新问题

1. **选择工具点击形状无反应**：见"已知问题 #2"
2. **碰撞体路径拖动**：角点 segIdx=-1 不对应真实命令，无法拖动（见"已知问题 #1"）

---

## 已知问题清单

### #1 碰撞体路径拖动不生效（HIGH）⭐优先修复

**文件位置**：`shapelab.html` 第 1099–1110 行 + 第 1229–1238 行

**问题**：`getShapeVerticesWithSegIdx()` 对 path 类型返回的顶点中，4个角点的 `segIdx` 为 `-1`，`startDragVertex()` 中对应分支无法执行。

**现状代码**：
```js
// 第1103-1109行：path返回6个顶点，但四角segIdx=-1
{ x: bounds.left, y: bounds.top, segIdx: -1 },  // ← 无法对应真实命令
...
// 第1231行：dragPathSegIndex=-1时，什么都不做
if (seg[0] === 'M') { seg[1] = x; seg[2] = y; }
```

**期望**：拖动路径端点时，曲线跟随变形。

**修复建议**：
- 路径只显示端点（首/尾），去掉四角
- 拖动时通过 segIdx 直接找到 path.path 中对应命令修改

---

### #2 选择工具点击无选中（MEDIUM）

**文件位置**：`shapelab.html` 第 1417–1434 行

**问题**：切换到选择工具后，偶尔出现点击形状无法选中的情况。

**修复方向**：
- 检查 `canvas.findTarget(e.e)` 在 `selection=true` 时的返回值
- 确认 `isDrawingMode=false` + `selection=true` 同时满足时 Fabric.js 的行为
- 可能需要在 `onMouseDown` 中加日志定位

---

### #3 动画帧切换覆盖原帧（MEDIUM）

**文件位置**：`shapelab.html` 第 1481–1494 行（`selectFrame`）+ 第 1496–1500 行（`saveKeyframe`）

**问题**：`loadFromJSON()` 恢复画布后，原来帧的 keyframes 数据如果未重新保存会丢失。

---

### #4 GIF 导出改变画布尺寸（MEDIUM）

**文件位置**：`shapelab.html` 第 1728–1731 行

```js
canvas.setWidth(gifW); canvas.setHeight(gifH);  // ← 修改了主画布
```

**修复**：使用离屏 canvas 渲染 GIF，不修改主画布。

---

### #5 移动端适配（LOW）

画布固定 960×680，小屏幕无法使用。

---

### #6 无法多选形状（LOW）

当前只能选中一个对象，需要支持 Shift+点击多选。

---

## 已验证可用的功能

✅ 自由绘制 + Douglas-Peucker 简化
✅ 4种规整（圆润/尖角/保持/智能）
✅ 路径闭合开关
✅ 橡皮擦
✅ 撤销/重做（Ctrl+Z/Y）
✅ 本地存储（LocalStorage）
✅ 关键帧动画（播放/暂停/循环）
✅ 粒子特效（4种预设）
✅ PNG/SVG/GIF 导出
✅ 启动画面

---

## 用户反馈记录

| 日期 | 反馈 | 处理结果 |
|------|------|----------|
| 2026-04-17 | 碰撞体编辑逻辑不行 | 重写了顶点系统，添加 segIdx 追踪 |
| 2026-04-17 | 只能画直线了（历史 bug） | 已修复，改用 Fabric.js 原生 isDrawingMode |
| 2026-04-17 | 松手后还有残影笔记 | 已修复，path:created 中先 remove 再 add |
| 2026-04-17 | 自动闭合路径 | 已修复，shouldClosePath 开关 |
| 2026-04-17 | 加个选择按钮 | 已添加，V 快捷键 |
| 2026-04-17 | 选择工具点击没反应 | 待修复，对应 #2 |

---

## 测试清单（修复后必测）

```
场景1：画曲线 → 松手 → 4个预览卡片出现 → 点"圆润"→ 变椭圆
场景2：画曲线 → 点"尖角"→ 变多边形
场景3：选工具 → 点形状 → 选中框出现 → 拖动 → Ctrl+Z撤销
场景4：碰撞体模式 → 选中多边形 → 拖顶点 → 形状变形
场景5：画形状 → S存 → 刷新 → 加载 → 恢复
场景6：动画：画→存帧1→移动→存帧2→播放→动画正常
场景7：导出PNG → 文件 1920×1360（2x）
场景8：S → 保存 → 提示"已保存"
```

---

## 代码规范提醒

- Fabric.js：`obj.path` 是 SVG 路径命令数组 `[['M',x,y],['L',x,y],['Q',cx,cy,x,y],...]`
- 修改 `path.path` 后必须调用 `obj.setCoords()` + `canvas.renderAll()`
- 状态变量集中在文件顶部（IIFE 内部，`let` 声明）
- 撤销/重做：任何画布修改前先 `saveState()`

---

## 交接记录

### 2026-04-17 第一轮

**完成**：碰撞体系统重写、选择工具添加
**待修**：#1 路径端点拖动、#2 选择点击无反应
**用户期望**：碰撞体可真正拖动变形，选择工具稳定可用

---

*本文件供 Agent 间通讯用，修改前先读"已知问题清单"。*
