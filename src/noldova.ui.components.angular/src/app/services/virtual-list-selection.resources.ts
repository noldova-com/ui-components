/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class VirtualListSelectionResources {
  public static readonly plainTextType: string = "text/plain";
  public static readonly markdownType: string = "text/markdown";
  public static readonly rowBreak: string = "\n";
  public static readonly markdownRowBreak: string = "\n\n";
  public static readonly edgeBreaksPattern: RegExp = /^\n+|\n+$/gu;
  public static readonly unselectable: string = "none";
  // A selection that is still being dragged reads nothing.
  public static readonly restMilliseconds: number = 200;
  public static readonly pageSize: number = 50;
  // Texts of more unread rows than this aren't read for a copy.
  public static readonly mostUnread: number = 2000;
}
