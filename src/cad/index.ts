
// CAD核心模块 - 参考Chili3D + OpenJSCAD + Design-Web架构
// 用于后续整合到目标项目

export * from './cad-types';
export * from './command-system';
export * from './snap-system';

// 全局导出 - 方便项目中使用
import { CommandManager } from './command-system';
import { SnapManager, DEFAULT_SNAP_CONFIG } from './snap-system';

export const globalCommandManager = new CommandManager();
export const globalSnapManager = new SnapManager(DEFAULT_SNAP_CONFIG);
