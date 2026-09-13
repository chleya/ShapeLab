# LibreDraft 生产级修复 - 验证检查清单

## SVG 层级
- [x] 图形元素（line/rect/circle/path/text）添加到 #elements 层
- [x] 控制点标记添加到 #markers 层
- [x] 删除元素时从正确层移除
- [x] z-order 正确：grid < elements < markers

## 选中颜色
- [x] AppState 包含 originalStroke 字段
- [x] 选中元素时保存原始描边颜色
- [x] 取消选中时恢复原始描边颜色
- [x] 用户自定义颜色在选中/取消选中后保持不变

## 填充颜色 + 删除按钮
- [x] changeFillColor 更新 fill 状态而非 stroke
- [x] changeStroke 更新 stroke 状态而非 fill
- [x] #remove-button 点击事件已绑定
- [x] 点击删除按钮可删除选中元素（通过 DeleteCommand）

## 平移与绘制
- [x] 左键点击不触发平移
- [x] 中键拖拽可平移画布
- [x] Alt+左键可平移画布
- [x] 绘图模式下左键操作正常

## 圆弧全角度
- [x] 大弧（>180°）可正常绘制
- [x] 逆时针弧可正常绘制
- [x] createArc() 仅三点共线时返回 null
- [x] 任意三点组合都能生成有效弧

## 矩形控制点 + 绘制方向
- [x] 矩形有 5 个控制点（tl/tr/br/bl/center）
- [x] 拖拽角标记可调整矩形大小
- [x] 可向左上方绘制矩形
- [x] 可向任意方向绘制矩形

## SVG 导入
- [x] 导入 SVG 不破坏画布结构
- [x] 导入的图形在 #elements 层
- [x] grid 和 markers 层保持完整
- [x] 导入的元素生成新 ID

## 撤销/重做 Command 类
- [x] DrawCommand 类已创建（execute/undo）
- [x] DeleteCommand 类已创建（execute/undo）
- [x] MoveCommand 类已创建（execute/undo）
- [x] ModifyCommand 类已创建（execute/undo）

## 撤销/重做接入
- [x] 绘制直线后 Ctrl+Z 可撤销
- [x] 绘制矩形后 Ctrl+Z 可撤销
- [x] 绘制圆形后 Ctrl+Z 可撤销
- [x] 绘制圆弧后 Ctrl+Z 可撤销
- [x] 添加文字后 Ctrl+Z 可撤销
- [x] 删除元素后 Ctrl+Z 可恢复
- [x] 移动元素后 Ctrl+Z 可撤销
- [x] Ctrl+Y 可重做已撤销的操作
- [x] 新操作清空 redoStack

## 废弃代码 + CSS
- [x] canvasListener.ts 已删除
- [x] CSS calc 表达式正确（有空格）
- [x] 画布区域正确偏移避开左侧工具栏

## 全面验证
- [x] webpack 编译成功，0 错误
- [ ] 浏览器控制台无运行时错误（需人工验证）
- [ ] 所有绘图工具正常工作（需人工验证）
- [ ] 选择工具正常工作（需人工验证）
- [ ] 撤销/重做系统完整可用（需人工验证）
- [ ] 捕捉和正交模式正常（需人工验证）
- [ ] 缩放和平移正常（需人工验证）
