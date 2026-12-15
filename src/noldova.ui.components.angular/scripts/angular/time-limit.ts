/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

// A limit on work that may never end, such as a call a stopped browser doesn't answer.
export class TimeLimit {
  // The work's value, or null once the limit, in milliseconds, passes first; the work itself goes on, and a later failure of it is ignored.
  public static async withinAsync<T>(work: Promise<T>, limit: number): Promise<T | null> {
    let timer: NodeJS.Timeout | undefined;
    const late = new Promise<null>(resolve => {
      timer = setTimeout(() => resolve(null), limit);
    });
    try {
      return await Promise.race([work, late]);
    }
    finally {
      clearTimeout(timer);
    }
  }
}
