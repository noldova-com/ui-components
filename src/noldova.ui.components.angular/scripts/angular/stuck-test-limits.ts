/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// The stuck test reporter's limits, in milliseconds.
export class StuckTestLimits {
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

  // How long a file may stay silent before Chromium's trace is read, while its buffer still holds the moment the file's page stopped.
  public readonly trace: number;

  public constructor(check: number, margin: number, load: number, pause: number, trace: number = 15_000) {
    this.check = check;
    this.margin = margin;
    this.load = load;
    this.pause = pause;
    this.trace = trace;
  }
}
