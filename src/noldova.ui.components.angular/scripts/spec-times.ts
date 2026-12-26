/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import path from "node:path";

import { AngularTestReport } from "./angular/angular-test-report.ts";
import { JsonFields } from "./angular/json-fields.ts";
import { SpecLogTimes } from "./angular/spec-log-times.ts";
import { SpecTimes } from "./angular/spec-times.ts";
import CommandFailedException from "./command-failed.exception.ts";
import Script from "./script.ts";

export class SpecTimesUpdate extends Script {
  private static readonly WORKSPACE_FOLDER: string = ".";
  private static readonly PROJECT: string = "components";
  private static readonly COMMAND: string = "gh";
  private static readonly REPOSITORY: readonly string[] = ["--repo", "noldova-com/ui-components"];
  private static readonly LIST: readonly string[] = ["run", "list", "--workflow", "build-and-test.yml", "--branch", "main", "--status", "success", "--limit", "3",
    "--json", "databaseId", "--jq", ".[].databaseId"];
  private static readonly JOBS: readonly string[] = ["--json", "jobs", "--jq", ".jobs[] | \"\\(.databaseId) \\(.name)\""];

  public override async runAsync(): Promise<void> {
    const runs = await this.readLinesAsync(SpecTimesUpdate.LIST);
    if (runs.length === 0)
      throw new CommandFailedException("main has no successful run to take the times from.");
    const times = new SpecLogTimes();
    for (const run of runs) {
      for (const job of await this.readLinesAsync(["run", "view", run, ...SpecTimesUpdate.JOBS])) {
        const separator = job.indexOf(" ");
        const target = SpecLogTimes.targetOf(job.slice(separator + 1));
        if (!Object.isNull(target))
          times.add(target, run, await this.readAsync(["run", "view", "--job", job.slice(0, separator), "--log"]));
      }
    }
    const file = path.join(SpecTimesUpdate.WORKSPACE_FOLDER, SpecTimes.FILE);
    const firstPart = JsonFields.parse(await this.readFileAsync(file), SpecTimes.FILE).object(SpecTimes.FIRST_PART);
    const specs = await new AngularTestReport(SpecTimesUpdate.WORKSPACE_FOLDER, SpecTimesUpdate.PROJECT).listSpecFilesAsync();
    await this.writeFileAsync(file, times.format(specs, firstPart));
    await this.writeLogAsync(`${SpecTimes.FILE} holds each target's times from the runs ${runs.join(", ")}.`);
  }

  private async readLinesAsync(arguments_: readonly string[]): Promise<readonly string[]> {
    return (await this.readAsync(arguments_)).split("\n").map(t => t.trim()).filter(t => t.length > 0);
  }

  private async readAsync(arguments_: readonly string[]): Promise<string> {
    return await this.readProcessOutputAsync(SpecTimesUpdate.COMMAND, [...arguments_, ...SpecTimesUpdate.REPOSITORY], SpecTimesUpdate.WORKSPACE_FOLDER);
  }
}

await new SpecTimesUpdate().runAsEntryPointAsync();
