import { Command } from "../stateManager";

export class CompositeCommand implements Command {
  description: string;
  private commands: Command[];

  constructor(description: string, commands: Command[]) {
    this.description = description;
    this.commands = commands;
  }

  execute(): void {
    this.commands.forEach((cmd) => cmd.execute());
  }

  undo(): void {
    [...this.commands].reverse().forEach((cmd) => cmd.undo());
  }
}
