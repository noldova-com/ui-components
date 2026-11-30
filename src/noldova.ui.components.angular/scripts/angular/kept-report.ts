/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

// A test run's report that npm test kept for the timing check, named by the order it was kept in, such as part-2.json.
export class KeptReport {
  private static readonly PREFIX: string = "part-";
  private static readonly EXTENSION: string = ".json";

  public readonly name: string;
  public readonly order: number;

  private constructor(name: string, order: number) {
    this.name = name;
    this.order = order;
  }

  public static nameOf(order: number): string {
    return `${KeptReport.PREFIX}${order}${KeptReport.EXTENSION}`;
  }

  // The kept report a file name names, or null for any other file, such as the skipped run's note.
  public static parse(name: string): KeptReport | null {
    return name.startsWith(KeptReport.PREFIX) && name.endsWith(KeptReport.EXTENSION)
      ? new KeptReport(name, Number(name.slice(KeptReport.PREFIX.length, -KeptReport.EXTENSION.length)))
      : null;
  }
}
