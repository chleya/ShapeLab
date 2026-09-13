
// CAD命令系统 - 参考Chili3D的Command架构
// 支持：执行、撤销、重做、可取消、重复操作、分步执行

import type { ICommand, ICancelableCommand, IStep, StepResult } from './cad-types';

// ========== 命令管理器 ==========
export class CommandManager {
  private history: ICommand[] = [];
  private historyIndex: number = -1;
  private readonly maxHistory: number = 50;
  private executingCommand: ICommand | null = null;

  async execute(command: ICommand): Promise<void> {
    // 如果当前有命令正在执行，先取消
    if (this.executingCommand) {
      await this.cancelCurrentCommand();
    }

    // 清除当前位置之后的历史
    if (this.historyIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIndex + 1);
    }

    // 执行命令
    this.executingCommand = command;
    try {
      await command.execute();
      
      // 如果命令可以撤销，添加到历史
      if (command.canUndo()) {
        this.history.push(command);
        this.historyIndex++;
        
        if (this.history.length > this.maxHistory) {
          this.history.shift();
          this.historyIndex--;
        }
      }
    } finally {
      this.executingCommand = null;
    }
  }

  async undo(): Promise<boolean> {
    if (this.historyIndex < 0) return false;
    
    const command = this.history[this.historyIndex];
    if (command.canUndo()) {
      await command.undo();
      this.historyIndex--;
      return true;
    }
    return false;
  }

  async redo(): Promise<boolean> {
    if (this.historyIndex >= this.history.length - 1) return false;
    
    this.historyIndex++;
    const command = this.history[this.historyIndex];
    await command.execute();
    return true;
  }

  private async cancelCurrentCommand(): Promise<void> {
    if (this.executingCommand && 'cancel' in this.executingCommand) {
      await (this.executingCommand as ICancelableCommand).cancel();
    }
    this.executingCommand = null;
  }

  clear(): void {
    this.history = [];
    this.historyIndex = -1;
  }

  canUndo(): boolean { return this.historyIndex >= 0; }
  canRedo(): boolean { return this.historyIndex < this.history.length - 1; }
  getHistoryLength(): number { return this.history.length; }
  getCurrentIndex(): number { return this.historyIndex; }
}

// ========== 分步执行系统 ==========
export class StepExecutor {
  private currentStep: IStep | null = null;
  private isExecuting: boolean = false;

  async executeSteps(steps: IStep[]): Promise<void> {
    this.isExecuting = true;
    
    try {
      for (const step of steps) {
        this.currentStep = step;
        const result = await step.execute();
        
        if (!result.success) {
          break;
        }
        
        // 如果有下一步，继续执行
        if (result.nextStep) {
          this.currentStep = result.nextStep;
          const nextResult = await result.nextStep.execute();
          if (!nextResult.success) break;
        }
      }
    } finally {
      this.isExecuting = false;
      this.currentStep = null;
    }
  }

  cancel(): void {
    this.isExecuting = false;
    this.currentStep = null;
  }

  getExecuting(): boolean { return this.isExecuting; }
  getCurrentStep(): IStep | null { return this.currentStep; }
}

// ========== 基础命令 ==========
export abstract class BaseCommand implements ICommand {
  abstract name: string;
  abstract description: string;

  abstract execute(): Promise<void>;
  abstract undo(): Promise<void>;
  canUndo(): boolean { return true; }
}

export abstract class CancelableCommand extends BaseCommand implements ICancelableCommand {
  protected _isCanceled: boolean = false;
  get isCanceled(): boolean { return this._isCanceled; }

  async cancel(): Promise<void> {
    this._isCanceled = true;
  }
}

// ========== 分步命令 ==========
export abstract class StepCommand extends CancelableCommand {
  protected abstract getSteps(): IStep[];

  async execute(): Promise<void> {
    const steps = this.getSteps();
    const executor = new StepExecutor();
    await executor.executeSteps(steps);
  }
}
