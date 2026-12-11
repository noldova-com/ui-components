/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { spawn } from "node:child_process";

import "@noldova/context.core";

// A process's native stack, each thread's, from the first tool that can attach to it: eu-stack, then gdb, then each again through sudo without a
// password, as Linux lets a process trace only its own descendants unless it runs as root. A tool that runs past its limit is killed and left
// behind with its pipes, as gdb can hang attaching to a thread that waits on the kernel and sudo passes no SIGKILL on to it, so the stall report
// itself never hangs. When no tool gives a stack, it says why each didn't, in one line.
export class NativeStack {
  public static readonly TOOLS: readonly (readonly string[])[] = [
    ["eu-stack", "-p", "%d"],
    ["gdb", "-batch", "-nx", "-p", "%d", "-ex", "thread apply all bt"],
    ["sudo", "-n", "eu-stack", "-p", "%d"],
    ["sudo", "-n", "gdb", "-batch", "-nx", "-p", "%d", "-ex", "thread apply all bt"]
  ];

  private static readonly PROCESS_ID: string = "%d";
  private static readonly LINE_LIMIT: number = 400;
  private static readonly OUTPUT_LIMIT: number = 4 * 1024 * 1024;
  private static readonly NONE: string = "no native stack: ";
  private static readonly CUT: string = "... the rest of the stack, %d lines, is left out";

  private readonly tools: readonly (readonly string[])[];
  private readonly limit: number;
  private readonly startTimer: (end: () => void, milliseconds: number) => () => void;

  // The timer that ends each tool at its limit is set by the given operation, which returns what clears it, so a test sets when it fires.
  public constructor(tools: readonly (readonly string[])[] = NativeStack.TOOLS, limit: number = 10_000,
    startTimer: (end: () => void, milliseconds: number) => () => void = NativeStack.startTimer) {
    this.tools = tools;
    this.limit = limit;
    this.startTimer = startTimer;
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

  // The tool's stack lines, or why it gave none. Its own timer settles it, so neither a tool that ignores SIGTERM nor a process it started that
  // holds its pipes open keeps it waiting.
  private tryAsync(command: string, commandArguments: readonly string[]): Promise<readonly string[] | string> {
    return new Promise<readonly string[] | string>(resolve => {
      const child = spawn(command, [...commandArguments], { shell: false, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
      const output: Buffer[] = [];
      const errorOutput: Buffer[] = [];
      let size = 0;
      const clearTimer = this.startTimer(() => {
        child.kill("SIGKILL");
        child.stdout.destroy();
        child.stderr.destroy();
        resolve(`"${command}" did not finish within ${this.limit} ms, so it was killed.`);
      }, this.limit);
      child.stdout.on("data", (t: Buffer) => {
        size += t.length;
        if (size <= NativeStack.OUTPUT_LIMIT)
          output.push(t);
      });
      child.stderr.on("data", (t: Buffer) => errorOutput.push(t));
      child.on("error", () => {
        clearTimer();
        resolve(`"${command}" could not start.`);
      });
      child.on("close", code => {
        clearTimer();
        resolve(NativeStack.readOutput(code, Buffer.concat(output).toString("utf8"), Buffer.concat(errorOutput).toString("utf8")));
      });
    });
  }

  private static startTimer(end: () => void, milliseconds: number): () => void {
    const timer = setTimeout(end, milliseconds);
    return () => clearTimeout(timer);
  }

  private static readOutput(exitCode: number | null, output: string, errorOutput: string): readonly string[] | string {
    const lines = output.split(/\r?\n/u).filter(t => t.trim() !== "");
    if (exitCode === 0 && lines.length > 0)
      return lines.length > NativeStack.LINE_LIMIT
        ? [...lines.slice(0, NativeStack.LINE_LIMIT), NativeStack.CUT.replace("%d", String(lines.length - NativeStack.LINE_LIMIT))]
        : lines;
    const reason = errorOutput.split(/\r?\n/u).find(t => t.trim() !== "");
    return `exit code ${String(exitCode)}${Object.isUndefined(reason) ? "" : `, ${reason.trim()}`}`;
  }
}
