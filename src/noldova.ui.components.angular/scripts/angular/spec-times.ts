/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import fs from "node:fs/promises";
import path from "node:path";

import { JsonFields } from "./json-fields.ts";

// The seconds spec files take on one system and architecture, by scripts/spec-times.json, which npm run spec-times writes. It lists only the
// files that take long somewhere, since the others are hundreds of short ones; a file it doesn't list, a new one too, counts by its size.
export class SpecTimes {
  public static readonly FILE: string = "scripts/spec-times.json";
  public static readonly FIRST_PART: string = "firstPart";
  public static readonly SPECS: string = "specs";

  private static readonly SECONDS_PER_BYTE: number = 0.00006;
  private static readonly ENCODING: BufferEncoding = "utf8";

  private readonly folder: string;
  private readonly target: string;
  private readonly firstPart: JsonFields;
  private readonly specs: JsonFields;

  private constructor(folder: string, target: string, times: JsonFields) {
    this.folder = folder;
    this.target = target;
    this.firstPart = times.object(SpecTimes.FIRST_PART);
    this.specs = times.object(SpecTimes.SPECS);
  }

  public static async readAsync(folder: string, target: string): Promise<SpecTimes> {
    return new SpecTimes(folder, target, JsonFields.parse(await fs.readFile(path.join(folder, SpecTimes.FILE), SpecTimes.ENCODING), SpecTimes.FILE));
  }

  // The seconds of the checks and the Node.js tests that only the first part runs, counted as spec files that run side by side.
  public get firstPartSeconds(): number {
    return this.firstPart.has(this.target) ? this.firstPart.number(this.target) : 0;
  }

  public async secondsOfAsync(spec: string): Promise<number> {
    if (this.specs.has(spec) && this.specs.object(spec).has(this.target))
      return this.specs.object(spec).number(this.target);
    return (await fs.stat(path.join(this.folder, spec))).size * SpecTimes.SECONDS_PER_BYTE;
  }
}
