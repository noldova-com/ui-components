/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// The stuck test reporter's limits, in milliseconds.
export class StuckTestLimits {
  private static readonly NUMBER: string = "number";

  // The load limit is over three times the longest start before a part's first file, 30.6 s on macOS x64 in main's last three runs of 2026-11-30.
  public static readonly DEFAULT: StuckTestLimits = new StuckTestLimits(5_000, 30_000, 100_000, 5_000);

  // How often the reporter checks the files.
  public readonly check: number;
  // How long past the longer of its file's test limit and the hook limit a file may stay silent.
  public readonly margin: number;
  // How long a file may load, and the whole run stay silent before any file runs.
  public readonly load: number;
  // How long each page has to answer the debugger's pause.
  public readonly pause: number;

  public constructor(check: number, margin: number, load: number, pause: number) {
    this.check = check;
    this.margin = margin;
    this.load = load;
    this.pause = pause;
  }

  // The limits a reporter's options in Vitest's configuration give, each a number of milliseconds under its own name, and the default for each
  // they leave out; Angular's builder gives a reporter it loads by path an empty object.
  public static fromOptions(options: unknown): StuckTestLimits {
    const read = (name: string, fallback: number): number => {
      const value: unknown = typeof options === "object" && !Object.isNull(options) ? Reflect.get(options, name) : undefined;
      return typeof value === StuckTestLimits.NUMBER ? Number(value) : fallback;
    };
    const fallback = StuckTestLimits.DEFAULT;
    return new StuckTestLimits(read("check", fallback.check), read("margin", fallback.margin), read("load", fallback.load), read("pause", fallback.pause));
  }
}
