
// CAD模块使用示例 - 展示如何在目标项目中使用

import { 
  globalCommandManager,
  globalSnapManager,
  CommandManager,
  SnapManager,
  BaseCommand,
  type RectShape,
  type CircleShape,
  type SnapPoint,
  type ICommand
} from './index';

// ============================================
// 示例1：命令系统
// ============================================

// 创建矩形命令
class CreateRectCommand extends BaseCommand {
  name = 'create-rect';
  description = '创建矩形';
  private savedShape: RectShape;

  constructor(rect: RectShape) {
    super();
    this.savedShape = rect;
  }

  async execute(): Promise<void> {
    console.log(`执行：创建矩形 ${this.savedShape.id}`);
    // 在实际项目中：canvas.add(fabric.Rect)
  }

  async undo(): Promise<void> {
    console.log(`撤销：移除矩形 ${this.savedShape.id}`);
    // 在实际项目中：canvas.remove()
  }
}

// 删除图形命令
class DeleteShapeCommand extends BaseCommand {
  name = 'delete-shape';
  description = '删除图形';
  private shapeId: string;

  constructor(shapeId: string) {
    super();
    this.shapeId = shapeId;
  }

  async execute(): Promise<void> {
    console.log(`执行：删除图形 ${this.shapeId}`);
  }

  async undo(): Promise<void> {
    console.log(`撤销：恢复图形 ${this.shapeId}`);
  }
}

// 使用命令管理器
async function example1_commands() {
  const cmdManager = new CommandManager();

  // 执行命令
  await cmdManager.execute(new CreateRectCommand({
    id: 'rect-1',
    type: 'rect',
    layerId: 'default',
    visible: true,
    locked: false,
    color: '#333333',
    strokeWidth: 2,
    x: 100, y: 100, width: 200, height: 150
  }));

  await cmdManager.execute(new CreateRectCommand({
    id: 'rect-2',
    type: 'rect',
    layerId: 'default',
    visible: true,
    locked: false,
    color: '#ff0000',
    strokeWidth: 3,
    x: 300, y: 200, width: 100, height: 100
  }));

  console.log(`历史长度: ${cmdManager.getHistoryLength()}`); // 2

  // 撤销
  await cmdManager.undo();
  console.log(`撤销后可重做: ${cmdManager.canRedo()}`); // true

  // 重做
  await cmdManager.redo();
}

// ============================================
// 示例2：捕捉系统
// ============================================

function example2_snap() {
  const snapMgr = new SnapManager({
    enabled: true,
    snapTypes: ['endpoint', 'midpoint', 'center', 'grid'],
    snapDistance: 15,
    gridSize: 20,
  });

  const shapes: RectShape[] = [
    {
      id: 'rect-1', type: 'rect', layerId: 'default',
      visible: true, locked: false, color: '#333333', strokeWidth: 2,
      x: 100, y: 100, width: 200, height: 150
    }
  ];

  // 鼠标靠近端点
  const snap1 = snapMgr.calculateSnap(102, 103, shapes);
  if (snap1) {
    console.log(`捕捉到端点: (${snap1.x}, ${snap1.y}), 类型: ${snap1.type}`);
  }

  // 鼠标靠近中心
  const snap2 = snapMgr.calculateSnap(201, 176, shapes);
  if (snap2) {
    console.log(`捕捉到中心: (${snap2.x}, ${snap2.y}), 类型: ${snap2.type}`);
  }

  // 网格捕捉
  const snap3 = snapMgr.calculateSnap(45, 42, shapes);
  if (snap3) {
    console.log(`捕捉到网格: (${snap3.x}, ${snap3.y}), 类型: ${snap3.type}`);
  }
}

// ============================================
// 示例3：在鼠标事件中使用（伪代码）
// ============================================

function example3_mouseEvents() {
  const cmdManager = new CommandManager();
  const snapManager = new SnapManager();
  let drawingStartPoint = null;

  // onMouseMove 事件
  function onMouseMove(mouseX: number, mouseY: number) {
    // 计算捕捉点
    const snapPoint = snapManager.calculateSnap(mouseX, mouseY, []);
    if (snapPoint) {
      console.log(`🎯 捕捉: ${snapPoint.prompt}`);
      // 使用捕捉点坐标
      return { x: snapPoint.x, y: snapPoint.y };
    }
    return { x: mouseX, y: mouseY };
  }

  // onMouseDown 事件
  function onMouseDown(mouseX: number, mouseY: number) {
    const point = onMouseMove(mouseX, mouseY);
    
    if (!drawingStartPoint) {
      drawingStartPoint = point;
      console.log(`起点: (${point.x}, ${point.y})`);
    } else {
      // 创建矩形命令
      const command: ICommand = {
        name: 'create-rect',
        description: '创建矩形',
        async execute() { console.log('创建矩形'); },
        async undo() { console.log('撤销矩形'); },
        canUndo() { return true; }
      };
      cmdManager.execute(command);
      drawingStartPoint = null;
    }
  }
}

// ============================================
// 运行示例
// ============================================

async function main() {
  console.log('=== CAD模块使用示例 ===\n');

  console.log('--- 示例1：命令系统 ---');
  await example1_commands();
  
  console.log('\n--- 示例2：捕捉系统 ---');
  example2_snap();
  
  console.log('\n=== 示例运行完成 ===');
}

main().catch(console.error);
