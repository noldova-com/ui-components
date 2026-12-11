/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { ProcessRunner } from "../processes/process-runner.ts";

// A process's native stack, each thread's, from the first tool that can attach to it: eu-stack, then gdb, then each again through sudo without a
// password, as Linux lets a process trace only its own descendants unless it runs as root, and a tool that runs past its limit is stopped, so the
// stall report itself never hangs. When no tool gives a stack, it says why each didn't, in one line.
export class NativeStack {
  public static readonly TOOLS: readonly (readonly string[])[] = [
    ["eu-stack", "-p", "%d"],
    ["gdb", "-batch", "-nx", "-p", "%d", "-ex", "thread apply all bt"],
    ["sudo", "-n", "eu-stack", "-p", "%d"],
    ["sudo", "-n", "gdb", "-batch", "-nx", "-p", "%d", "-ex", "thread apply all bt"]
  ];

  private static readonly PROCESS_ID: string = "%d";
  private static readonly LINE_LIMIT: number = 400;
  private static readonly NONE: string = "no native stack: ";
  private static readonly CUT: string = "... the rest of the stack, %d lines, is left out";
  private static readonly THREW: string = "a value that isn't an Error was thrown";

  private readonly tools: readonly (readonly string[])[];
  private readonly limit: number;
  private readonly runner: ProcessRunner;

  public constructor(tools: readonly (readonly string[])[] = NativeStack.TOOLS, limit: number = 10_000, runner: ProcessRunner = new ProcessRunner()) {
    this.tools = tools;
    this.limit = limit;
    this.runner = runner;
  }

  public async readAsync(id: number): Promise<readonly string[]> {
    const failures: string[] = [];
    for (const tool of this.tools) {
      const [command, ...commandArguments] = tool.map(t => t === NativeStack.PROCESS_ID ? String(id) : t);
      if (Object.isUndefined(command))
        continue;
      const read = await this.tryAsync(command, commandArguments);
      if (Array.isArray(read))
        return read;
      failures.push(`${command}: ${read}`);
    }
    return [`${NativeStack.NONE}${failures.join("; ")}`];
  }

  // The tool's stack lines, or why it gave none.
  private async tryAsync(command: string, commandArguments: readonly string[]): Promise<readonly string[] | string> {
    try {
      const result = await this.runner.captureAsync(command, commandArguments, process.cwd(), this.limit);
      const lines = result.output.split(/\r?\n/u).filter(t => t.trim() !== "");
      if (result.isSuccessful && lines.length > 0)
        return lines.length > NativeStack.LINE_LIMIT
          ? [...lines.slice(0, NativeStack.LINE_LIMIT), NativeStack.CUT.replace("%d", String(lines.length - NativeStack.LINE_LIMIT))]
          : lines;
      const reason = result.errorOutput.split(/\r?\n/u).find(t => t.trim() !== "");
      return `exit code ${String(result.exitCode)}${Object.isUndefined(reason) ? "" : `, ${reason.trim()}`}`;
    } catch (error) {
      return error instanceof Error ? error.message : NativeStack.THREW;
    }
  }
}
