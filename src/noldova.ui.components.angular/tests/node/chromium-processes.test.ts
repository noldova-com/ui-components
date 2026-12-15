/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { access, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";

import { ChromiumProcesses } from "../../scripts/angular/chromium-processes.ts";
import { NativeStack } from "../../scripts/angular/native-stack.ts";

// A /proc tree in a temporary folder: each process's stat and command line, and each thread's stat and wait channel.
class FakeProc {
  public readonly root: string;

  public constructor(root: string) {
    this.root = root;
  }

  public static async createAsync(): Promise<FakeProc> {
    return new FakeProc(await mkdtemp(path.join(tmpdir(), "chromium-processes-")));
  }

  // A command line as Linux keeps it, its arguments ended by nulls, or as Chromium rewrites it, joined by spaces.
  public async processAsync(id: number, parent: number, commandLine: readonly string[], isRewritten: boolean = false): Promise<void> {
    await mkdir(path.join(this.root, String(id)), { recursive: true });
    await writeFile(path.join(this.root, String(id), "stat"), FakeProc.statOf(id, "process", "S", parent, 0));
    await writeFile(path.join(this.root, String(id), "cmdline"), isRewritten ? commandLine.join(" ") : `${commandLine.join("\0")}\0`);
  }

  public async threadAsync(process: number, id: number, name: string, state: string, ticks: number, wait: string | null): Promise<void> {
    const directory = path.join(this.root, String(process), "task", String(id));
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, "stat"), FakeProc.statOf(id, name, state, process, ticks));
    if (!Object.isNull(wait))
      await writeFile(path.join(directory, "wchan"), wait);
  }

  // A stat line as Linux writes it, with the CPU time split between user and system time.
  private static statOf(id: number, name: string, state: string, parent: number, ticks: number): string {
    const user = Math.floor(ticks / 2);
    return `${id} (${name}) ${state} ${parent} ${id} ${id} 0 -1 4194560 100 0 0 0 ${user} ${ticks - user} 0 0 20 0 1 0\n`;
  }
}

// Changes the tree between the two reads, as running threads do: one uses CPU, one starts and a process ends.
class SteppedProcesses extends ChromiumProcesses {
  private readonly proc: FakeProc;

  public constructor(proc: FakeProc, stack: NativeStack) {
    super(proc.root, "linux", 250, stack);
    this.proc = proc;
  }

  protected override async waitAsync(): Promise<void> {
    await this.proc.threadAsync(300, 312, "Chrome_ChildIOT", "S", 8, "0");
    await this.proc.threadAsync(300, 313, "Media", "S", 2, "0");
    await rename(path.join(this.proc.root, "301", "task"), path.join(this.proc.root, "301", "ended"));
  }
}

class FakeStack extends NativeStack {
  public readonly read: number[] = [];

  public override async readAsync(id: number): Promise<readonly string[]> {
    this.read.push(id);
    return [`#0 poll ${id}`];
  }
}

// A stack tool that Node.js is: it runs the given script with the process id as its argument.
class NodeTool {
  public static of(script: string): readonly string[] {
    return [process.execPath, "-e", script, "%d"];
  }

  // A tool that writes the given text, run as a script, to a file once it has started, in a whole, then runs the script.
  public static startedOf(file: string, text: string, script: string): readonly string[] {
    const written = `const fs = require('node:fs'); fs.writeFileSync(${JSON.stringify(`${file}.part`)}, String(${text})); `
      + `fs.renameSync(${JSON.stringify(`${file}.part`)}, ${JSON.stringify(file)})`;
    return NodeTool.of(`${script}; ${written}`);
  }
}

// Native stack timers that fire only when the test says: each tool's end is kept, and the timer never fires on its own.
class StackTimers {
  public static readonly NEVER: (end: () => void, milliseconds: number) => () => void = () => () => undefined;

  public readonly ends: (() => void)[] = [];

  public readonly start: (end: () => void, milliseconds: number) => () => void = end => {
    this.ends.push(end);
    return () => undefined;
  };

  // Half the suite's limit, a guard against a tool that never writes its file rather than a pass condition.
  private static readonly WRITE_LIMIT: number = 15_000;

  // Ends the tool whose timer was set last once it has written the given file, and gives the file's text.
  public async endOnceWrittenAsync(file: string): Promise<string> {
    const started = performance.now();
    while (!await access(file).then(() => true, () => false)) {
      if (performance.now() - started > StackTimers.WRITE_LIMIT)
        throw new Error(`the stack tool didn't write ${file} within ${StackTimers.WRITE_LIMIT} ms`);
      await new Promise<void>(resolve => setTimeout(resolve, 10));
    }
    this.ends.at(-1)?.();
    return await readFile(file, "utf8");
  }
}

describe("ChromiumProcesses", () => {
  let proc: FakeProc = new FakeProc("");

  before(async () => {
    proc = await FakeProc.createAsync();
    await proc.processAsync(100, 1, ["node", "vitest.mjs"]);
    await proc.processAsync(200, 100, ["chrome", "--headless", "--remote-debugging-pipe"]);
    await proc.threadAsync(200, 200, "headless_shell", "S", 60, "do_epoll_wait");
    await proc.processAsync(210, 200, ["chrome", "--type=zygote"]);
    await proc.processAsync(300, 210, ["chrome", "--type=renderer", "--renderer-client-id=5"], true);
    await proc.threadAsync(300, 300, "web (main) x", "D", 40, "futex_wait_queue");
    await proc.threadAsync(300, 310, "Compositor", "S", 0, "0");
    await proc.threadAsync(300, 311, "ThreadPoolForeg", "R", 0, null);
    await proc.threadAsync(300, 312, "Chrome_ChildIOT", "S", 5, "0");
    await mkdir(path.join(proc.root, "300", "task", "314"));
    await proc.processAsync(301, 200, ["chrome", "--type=gpu-process"]);
    await proc.threadAsync(301, 301, "headless_shell", "S", 0, "0");
    await proc.processAsync(500, 1, ["chrome", "--type=renderer"]);
    await proc.processAsync(600, 100, ["node", "worker.js"]);
    await mkdir(path.join(proc.root, "700"));
    await mkdir(path.join(proc.root, "self"));
  });

  after(async () => {
    await rm(proc.root, { recursive: true, force: true });
  });

  it("says it reads the processes only on Linux", async () => {
    const lines = await new ChromiumProcesses(proc.root, "darwin", 0, new FakeStack()).describeAsync(100);

    assert.deepEqual(lines, ["Chromium's processes: read from /proc on Linux only"]);
  });

  it("finds no Chromium process under a process without one, past a process that is not Chromium and one that ended", async () => {
    assert.deepEqual(await new ChromiumProcesses(proc.root, "linux", 0, new FakeStack()).describeAsync(600), [
      "Chromium's processes: none found under this process"
    ]);
  });

  it("lists each Chromium process under the given one, its main thread, each thread that runs, waits or used CPU, and a renderer's stack", async () => {
    const stack = new FakeStack();

    const lines = await new SteppedProcesses(proc, stack).describeAsync(100, new Map([[300, ", session first"]]));

    assert.deepEqual([lines, stack.read], [[
      "Chromium's processes, with each thread's state, the kernel function it waits in and the CPU it used over 250 ms:",
      "  browser 200:",
      "    main thread headless_shell 200: S, in do_epoll_wait, 0 ms of CPU",
      "  zygote 210:",
      "    ended before its second read",
      "  renderer 300, session first:",
      "    main thread web (main) x 300: D, in futex_wait_queue, 0 ms of CPU",
      "    thread ThreadPoolForeg 311: R, in no kernel function, 0 ms of CPU",
      "    thread Chrome_ChildIOT 312: S, in no kernel function, 30 ms of CPU",
      "    thread Media 313: S, in no kernel function, 20 ms of CPU",
      "    threads left out, which slept and used no CPU: 1",
      "    #0 poll 300",
      "  gpu-process 301:",
      "    ended before its second read"
    ], [300]]);
  });
});

describe("NativeStack", () => {
  let folder: string = "";

  before(async () => {
    folder = await mkdtemp(path.join(tmpdir(), "native-stack-"));
  });

  after(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  it("gives the first tool's stack that attaches, with the process id in its arguments", async () => {
    const stack = new NativeStack([[], NodeTool.of("process.exit(1)"), NodeTool.of("console.log('#0 poll of ' + process.argv[1])")], 10_000, StackTimers.NEVER);

    assert.deepEqual(await stack.readAsync(300), ["#0 poll of 300"]);
  });

  it("says why each tool gave no stack: it didn't start, failed with or without a reason, wrote nothing or ran past its limit", async () => {
    const started = path.join(folder, "started");
    const timers = new StackTimers();
    const stack = new NativeStack([
      ["no-such-stack-tool-51", "-p", "%d"],
      NodeTool.of("console.error('\\nptrace: Operation not permitted.'); process.exit(1)"),
      NodeTool.of("process.exit(2)"),
      NodeTool.of("console.log('  ')"),
      NodeTool.startedOf(started, "process.pid", "setInterval(() => undefined, 1000)")
    ], 2_000, timers.start);

    const read = stack.readAsync(300);
    await timers.endOnceWrittenAsync(started);
    const lines = await read;

    assert.deepEqual(lines, [[
      "no native stack: no-such-stack-tool-51: \"no-such-stack-tool-51\" could not start.",
      `${process.execPath}: exit code 1, ptrace: Operation not permitted.`,
      `${process.execPath}: exit code 2`,
      `${process.execPath}: exit code 0`,
      `${process.execPath}: "${process.execPath}" did not finish within 2000 ms, so it was killed.`
    ].join("; ")]);
  });

  it("kills a tool that ignores SIGTERM at its limit and doesn't wait for the pipes a process it started holds open", async () => {
    const holder = path.join(folder, "holder");
    const holding = "const holder = require('node:child_process')"
      + ".spawn(process.execPath, ['-e', 'setInterval(() => undefined, 1000)'], { stdio: 'inherit', detached: true })";
    const ignoring = "process.on('SIGTERM', () => undefined); setInterval(() => undefined, 1000)";
    const timers = new StackTimers();
    const stack = new NativeStack([NodeTool.startedOf(holder, "holder.pid", `${holding}; ${ignoring}`)], 500, timers.start);

    const read = stack.readAsync(300);
    const holderId = Number(await timers.endOnceWrittenAsync(holder));
    try {
      assert.deepEqual(await read, [`no native stack: ${process.execPath}: "${process.execPath}" did not finish within 500 ms, so it was killed.`]);
    } finally {
      process.kill(holderId);
    }
  });

  it("leaves out a stack's lines past its limit, saying how many", async () => {
    const lines = await new NativeStack([NodeTool.of("for (let i = 0; i < 405; i++) console.log('#' + i)")], 10_000, StackTimers.NEVER).readAsync(300);

    assert.deepEqual([lines.length, lines[0], lines[399], lines[400]], [401, "#0", "#399", "... the rest of the stack, 5 lines, is left out"]);
  });

  it("keeps no more than 4 MiB of a tool's output", async () => {
    const lines = await new NativeStack([NodeTool.of("process.stdout.write('#'.repeat(6 * 1024 * 1024) + '\\n')")], 10_000, StackTimers.NEVER).readAsync(300);

    assert.deepEqual([lines.length, lines.join("").length <= 4 * 1024 * 1024], [1, true]);
  });
});
