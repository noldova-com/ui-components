/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import path from "node:path";

import "@noldova/context.core";

// The spec files a maintainer accepted over their budget, with the median test each is held to, from the table under the README's Accepted
// times heading: each row names a file by its path from the repository's root, in backticks, then its time in milliseconds.
export class AcceptedTimes {
  public static readonly HEADING: string = "### Accepted times";
  private static readonly ROW: RegExp = /^\| `([^`]+)` \| ([\d,]+) ms \|/u;
  private static readonly HEADING_START: string = "#";
  private static readonly THOUSANDS: RegExp = /,/gu;

  // Each accepted file's time, by its path from the given workspace folder, as the timing check names files; none when the README has no
  // such heading.
  public static parse(readme: string, root: string, workspace: string): ReadonlyMap<string, number> {
    const lines = readme.split(/\r?\n/u);
    const start = lines.indexOf(AcceptedTimes.HEADING);
    const accepted = new Map<string, number>();
    if (start < 0)
      return accepted;
    for (const line of lines.slice(start + 1)) {
      if (line.startsWith(AcceptedTimes.HEADING_START))
        break;
      const row = AcceptedTimes.ROW.exec(line);
      if (Object.isNull(row))
        continue;
      const [, file = String.empty, time = String.empty] = row;
      accepted.set(path.relative(workspace, path.join(root, file)).split(path.sep).join(path.posix.sep), Number(time.replace(AcceptedTimes.THOUSANDS, String.empty)));
    }
    return accepted;
  }
}
