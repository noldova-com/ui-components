/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class VirtualListThumbResources {
  // The shortest thumb the browsers draw is about this long, and a press this near to a thumb is on it: each browser rounds its thumb in its own way.
  public static readonly virtualListThumbLength: number = 20;
  public static readonly virtualListThumbReach: number = 2;
}
