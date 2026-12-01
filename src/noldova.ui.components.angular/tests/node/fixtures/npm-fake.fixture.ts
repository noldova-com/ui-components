/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import type { NpmFakeRun } from "./npm-fake-run.fixture.ts";

export class NpmFakeFixture implements AsyncDisposable {
  private static readonly SCRIPT: string = [
    "import { appendFileSync, readFileSync, writeFileSync } from \"node:fs\";",
    "import path from \"node:path\";",
    "const folder = import.meta.dirname;",
    "appendFileSync(path.join(folder, \"calls.txt\"), JSON.stringify(process.argv.slice(2)) + \"\\n\");",
    "const calls = readFileSync(path.join(folder, \"calls.txt\"), \"utf8\").trim().split(\"\\n\").length;",
    "const [status, lines, ending] = JSON.parse(readFileSync(path.join(folder, \"plan.json\"), \"utf8\"))[calls - 1];",
    "writeFileSync(path.join(process.env.npm_config_logs_dir, \"run-debug-0.log\"), lines.map(t => t + ending).join(\"\"));",
    "process.exitCode = status;"
  ].join("\n");

  public readonly folder: string;
  public readonly script: string;

  private constructor(folder: string) {
    this.folder = folder;
    this.script = path.join(folder, "npm.mjs");
  }

  public static async createAsync(plan: readonly NpmFakeRun[], ending: string): Promise<NpmFakeFixture> {
    const fake = new NpmFakeFixture(await mkdtemp(path.join(tmpdir(), "npm-fake-")));
    await writeFile(fake.script, NpmFakeFixture.SCRIPT);
    await writeFile(path.join(fake.folder, "calls.txt"), "");
    await writeFile(path.join(fake.folder, "plan.json"), JSON.stringify(plan.map(t => [t.status, t.lines, ending])));
    return fake;
  }

  public async readCallsAsync(): Promise<readonly string[]> {
    return (await readFile(path.join(this.folder, "calls.txt"), "utf8")).split("\n").filter(t => t.length > 0);
  }

  public async [Symbol.asyncDispose](): Promise<void> {
    await rm(this.folder, { recursive: true, force: true });
  }
}
