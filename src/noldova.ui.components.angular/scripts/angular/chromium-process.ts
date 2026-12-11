/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ChromiumThread } from "./chromium-thread.ts";

// A Chromium process the run launched: its process id, its role, the value of its --type switch, such as renderer or gpu-process, or browser, and
// its threads at the first of the two reads that measure their CPU.
export class ChromiumProcess {
  public readonly id: number;
  public readonly role: string;
  public threads: readonly ChromiumThread[] = [];

  public constructor(id: number, role: string) {
    this.id = id;
    this.role = role;
  }
}
