/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { UnbrokenRunResources } from "./unbroken-run.resources.js";

export class UnbrokenRun {
  // Looks back from the end of each possible run, so it reads only a few characters of every run's length in a text of words.
  public static isIn(text: string, length: number = UnbrokenRunResources.unbrokenLength): boolean {
    let start = 0;
    while (start + length <= text.length) {
      let at = start + length - 1;
      while (at >= start && !UnbrokenRun.isBreak(text.charCodeAt(at)))
        at--;
      if (at < start)
        return true;
      start = at + 1;
    }
    return false;
  }

  private static isBreak(code: number): boolean {
    return code <= UnbrokenRunResources.unbrokenSpaceCode || code >= UnbrokenRunResources.unbrokenWideCode;
  }
}
