/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class FieldKerningResources {
  public static readonly kerningProperty: string = "font-kerning";
  public static readonly kerningOff: string = "none";
  public static readonly kerningUndoInputs: ReadonlySet<string> = new Set(["historyUndo", "historyRedo"]);
}
