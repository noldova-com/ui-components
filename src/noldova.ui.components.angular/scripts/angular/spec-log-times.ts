/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import CommandFailedException from "../command-failed.exception.ts";
import type { JsonFields } from "./json-fields.ts";
import { SpecTimes } from "./spec-times.ts";

// Each spec file's seconds from the logs of Build and test's jobs, one log for each job of a run.
export class SpecLogTimes {
  private static readonly JOB: RegExp = /^Build and test \/ (?<target>(?:Linux|Windows|macOS) (?:x64|arm64))(?: \(\d of \d\))?$/u;
  private static readonly SPEC: RegExp = /✓ +components \(chromium\) +(?<spec>\S+\.spec\.ts) .* (?<milliseconds>\d+)ms\s*$/u;
  private static readonly COLOR: RegExp = /\u001b\[[0-9;]*m/gu;
  private static readonly SHORTEST_SECONDS: number = 3;
  private static readonly MILLISECONDS_PER_SECOND: number = 1000;
  private static readonly TARGETS: ReadonlyMap<string, string> = new Map([
    ["Linux x64", "linux-x64"],
    ["Linux arm64", "linux-arm64"],
    ["Windows x64", "win32-x64"],
    ["Windows arm64", "win32-arm64"],
    ["macOS x64", "darwin-x64"],
    ["macOS arm64", "darwin-arm64"]
  ]);

  private readonly targets: Map<string, Map<string, Map<string, number>>> = new Map();

  public static targetOf(job: string): string | null {
    return SpecLogTimes.TARGETS.get(SpecLogTimes.JOB.exec(job)?.groups?.["target"] ?? "") ?? null;
  }

  public add(target: string, run: string, log: string): void {
    const specs = this.targets.get(target) ?? new Map<string, Map<string, number>>();
    this.targets.set(target, specs);
    let count = 0;
    for (const line of log.replaceAll(SpecLogTimes.COLOR, "").split("\n")) {
      const groups = SpecLogTimes.SPEC.exec(line)?.groups;
      const spec = groups?.["spec"]?.replaceAll("\\", "/");
      if (Object.isUndefined(spec))
        continue;
      count++;
      const runs = specs.get(spec) ?? new Map<string, number>();
      specs.set(spec, runs);
      runs.set(run, (runs.get(run) ?? 0) + Number(groups?.["milliseconds"]) / SpecLogTimes.MILLISECONDS_PER_SECOND);
    }
    if (count === 0)
      throw new CommandFailedException(`The run ${run} has a log of ${target} that lists no spec file.`);
  }

  public format(specs: readonly string[], firstPart: JsonFields): string {
    const targets = [...this.targets.keys()].sort();
    const lines = specs.flatMap(spec => {
      const times = targets.map(t => SpecLogTimes.median([...this.targets.get(t)?.get(spec)?.values() ?? []]));
      return Math.max(...times) < SpecLogTimes.SHORTEST_SECONDS ? [] : [`    "${spec}": { ${targets.map((t, i) => `"${t}": ${Math.round(times[i] ?? 0)}`).join(", ")} }`];
    });
    const own = firstPart.names().map(t => `"${t}": ${firstPart.number(t)}`).join(", ");
    return `{\n  "${SpecTimes.FIRST_PART}": { ${own} },\n  "${SpecTimes.SPECS}": {\n${lines.join(",\n")}\n  }\n}\n`;
  }

  private static median(times: readonly number[]): number {
    const sorted = [...times].sort((left, right) => left - right);
    const middle = sorted.slice(Math.floor((sorted.length - 1) / 2), Math.floor(sorted.length / 2) + 1);
    return middle.reduce((sum, t) => sum + t, 0) / Math.max(1, middle.length);
  }
}
