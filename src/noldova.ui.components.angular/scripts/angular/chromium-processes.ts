/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import "@noldova/context.core";

import { ChromiumProcess } from "./chromium-process.ts";
import { ChromiumThread } from "./chromium-thread.ts";
import { NativeStack } from "./native-stack.ts";

// What each Chromium process the run launched is doing when the run stops, read from Linux's /proc (#51). A page whose debugger doesn't turn on has
// its renderer's main thread blocked outside JavaScript; each thread's state, the kernel function it waits in and the CPU it uses over a short
// interval tell a thread that waits in the kernel or on a lock from one that spins, and the renderer's native stack, when a tool can attach to it,
// names the function. The processes are the descendants of the given one, Vitest's, whose command line has a --type switch or the switch Playwright
// launches the browser with; each lists its main thread and each other thread that runs, waits on the kernel or used CPU.
export class ChromiumProcesses {
  private static readonly LINUX: string = "linux";
  private static readonly ELSEWHERE: string = "Chromium's processes: read from /proc on Linux only";
  private static readonly NONE: string = "Chromium's processes: none found under this process";
  private static readonly HEADER: string = "Chromium's processes, with each thread's state, the kernel function it waits in and the CPU it used over %d ms:";
  private static readonly GONE: string = "    ended before its second read";
  private static readonly LEFT_OUT: string = "    threads left out, which slept and used no CPU: %d";
  private static readonly TYPE: string = "--type=";
  private static readonly PLAYWRIGHT_BROWSER: string = "--remote-debugging-pipe";
  private static readonly BROWSER: string = "browser";
  private static readonly RENDERER: string = "renderer";
  private static readonly NO_WAIT: string = "0";
  private static readonly PROCESS_ID: RegExp = /^\d+$/u;
  private static readonly ACTIVE_STATES: readonly string[] = ["R", "D"];
  // Linux's clock tick is 1/100 s on every architecture Chromium runs on.
  private static readonly TICK: number = 10;
  private static readonly STATE_FIELD: number = 0;
  private static readonly PARENT_FIELD: number = 1;
  private static readonly USER_TIME_FIELD: number = 11;
  private static readonly SYSTEM_TIME_FIELD: number = 12;

  private readonly root: string;
  private readonly platform: string;
  private readonly interval: number;
  private readonly stack: NativeStack;

  public constructor(root: string = "/proc", platform: string = process.platform, interval: number = 1_000, stack: NativeStack = new NativeStack()) {
    this.root = root;
    this.platform = platform;
    this.interval = interval;
    this.stack = stack;
  }

  // What each process does, with what the given names add to its process id, such as a renderer's browser session.
  public async describeAsync(ancestor: number, names: ReadonlyMap<number, string> = new Map()): Promise<readonly string[]> {
    if (this.platform !== ChromiumProcesses.LINUX)
      return [ChromiumProcesses.ELSEWHERE];
    const processes = await this.chromiumOfAsync(ancestor);
    if (processes.length === 0)
      return [ChromiumProcesses.NONE];
    await Promise.all(processes.map(async t => {
      t.threads = await this.threadsOfAsync(t.id);
    }));
    await this.waitAsync();
    const described = await Promise.all(processes.map(t => this.describeProcessAsync(t, names.get(t.id) ?? "")));
    return [ChromiumProcesses.HEADER.replace("%d", String(this.interval)), ...described.flat()];
  }

  private async describeProcessAsync(chromium: ChromiumProcess, name: string): Promise<readonly string[]> {
    const threads = await this.threadsOfAsync(chromium.id);
    const stack = chromium.role === ChromiumProcesses.RENDERER ? await this.stack.readAsync(chromium.id) : [];
    return [`  ${chromium.role} ${chromium.id}${name}:`, ...ChromiumProcesses.describeThreads(chromium, threads), ...stack.map(t => `    ${t}`)];
  }

  // The time between the two reads that measure each thread's CPU.
  protected async waitAsync(): Promise<void> {
    await new Promise<void>(resolve => setTimeout(resolve, this.interval));
  }

  // Chromium leaves its main thread's name the process's, so the main thread is the one whose id is the process's.
  private static describeThreads(chromium: ChromiumProcess, after: readonly ChromiumThread[]): readonly string[] {
    if (after.length === 0)
      return [ChromiumProcesses.GONE];
    const main = String(chromium.id);
    const earlier = new Map(chromium.threads.map(t => [t.id, t.ticks]));
    const lines: string[] = [];
    for (const thread of after) {
      const ticks = earlier.get(thread.id);
      const used = (thread.ticks - (Object.isUndefined(ticks) ? 0 : ticks)) * ChromiumProcesses.TICK;
      if (thread.id === main || ChromiumProcesses.ACTIVE_STATES.includes(thread.state) || used !== 0)
        lines.push(ChromiumProcesses.describeThread(thread, thread.id === main, used));
    }
    return after.length === lines.length ? lines : [...lines, ChromiumProcesses.LEFT_OUT.replace("%d", String(after.length - lines.length))];
  }

  private static describeThread(thread: ChromiumThread, isMain: boolean, used: number): string {
    const wait = thread.wait === ChromiumProcesses.NO_WAIT ? "in no kernel function" : `in ${thread.wait}`;
    return `    ${isMain ? "main thread" : "thread"} ${thread.name} ${thread.id}: ${thread.state}, ${wait}, ${used} ms of CPU`;
  }

  // The process's descendants, the children of each process found so far, whose command line names a Chromium role.
  private async chromiumOfAsync(ancestor: number): Promise<readonly ChromiumProcess[]> {
    const parents = new Map<string, string>();
    const ids = (await readdir(this.root)).filter(t => ChromiumProcesses.PROCESS_ID.test(t));
    await Promise.all(ids.map(async t => {
      const stat = await this.readAsync(path.join(this.root, t, "stat"));
      if (!Object.isNull(stat))
        parents.set(t, ChromiumProcesses.fieldOf(stat, ChromiumProcesses.PARENT_FIELD));
    }));
    const descendants: string[] = [];
    const reached = new Set([String(ancestor)]);
    let isGrowing = true;
    while (isGrowing) {
      const children = [...parents].filter(([id, parent]) => reached.has(parent) && !reached.has(id)).map(([id]) => id);
      children.forEach(t => reached.add(t));
      descendants.push(...children);
      isGrowing = children.length > 0;
    }
    const processes = await Promise.all(descendants.map(async t => new ChromiumProcess(Number(t), await this.roleOfAsync(t))));
    return processes.filter(t => t.role !== "").sort((a, b) => a.id - b.id);
  }

  private async roleOfAsync(id: string): Promise<string> {
    const commandLine = await this.readAsync(path.join(this.root, id, "cmdline"));
    if (Object.isNull(commandLine))
      return "";
    // Chromium rewrites its processes' titles, which joins their command lines with spaces in place of the nulls between arguments.
    const switches = commandLine.split(/[\0 ]/u);
    const type = switches.find(t => t.startsWith(ChromiumProcesses.TYPE));
    if (!Object.isUndefined(type))
      return type.slice(ChromiumProcesses.TYPE.length);
    return switches.includes(ChromiumProcesses.PLAYWRIGHT_BROWSER) ? ChromiumProcesses.BROWSER : "";
  }

  private async threadsOfAsync(id: number): Promise<readonly ChromiumThread[]> {
    const tasks = path.join(this.root, String(id), "task");
    const ids = [...await this.listAsync(tasks)].sort((a, b) => Number(a) - Number(b));
    const threads = await Promise.all(ids.map(t => this.threadOfAsync(path.join(tasks, t), t)));
    return threads.filter(t => !Object.isNull(t));
  }

  private async threadOfAsync(directory: string, id: string): Promise<ChromiumThread | null> {
    const [stat, wait] = await Promise.all([this.readAsync(path.join(directory, "stat")), this.readAsync(path.join(directory, "wchan"))]);
    if (Object.isNull(stat))
      return null;
    const user = Number(ChromiumProcesses.fieldOf(stat, ChromiumProcesses.USER_TIME_FIELD));
    const system = Number(ChromiumProcesses.fieldOf(stat, ChromiumProcesses.SYSTEM_TIME_FIELD));
    const name = stat.slice(stat.indexOf("(") + 1, stat.lastIndexOf(")"));
    const state = ChromiumProcesses.fieldOf(stat, ChromiumProcesses.STATE_FIELD);
    return new ChromiumThread(id, name, state, Object.isNull(wait) ? ChromiumProcesses.NO_WAIT : wait.trim(), user + system);
  }

  // A field of a stat file after its name, which is in parentheses and may hold spaces and parentheses itself, so the fields start after the last.
  private static fieldOf(stat: string, field: number): string {
    const fields = stat.slice(stat.lastIndexOf(")") + 2).trim().split(" ");
    const value = fields[field];
    return Object.isUndefined(value) ? "" : value;
  }

  // A process or thread may end while it is read, so a file that can't be read is null.
  private async readAsync(file: string): Promise<string | null> {
    try {
      return await readFile(file, "utf8");
    } catch {
      return null;
    }
  }

  private async listAsync(directory: string): Promise<readonly string[]> {
    try {
      return await readdir(directory);
    } catch {
      return [];
    }
  }
}
