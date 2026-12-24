/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class UnbrokenRunResources {
  // How many characters without a space make a run that is drawn without kerning: longer than a word or a usual address, and still cheap to lay out with it.
  public static readonly unbrokenLength: number = 500;
  // A field that dropped its kerning takes it back once its longest run is shorter than this, so a run that grows and shrinks around the length above moves no line.
  public static readonly unbrokenReturnLength: number = 250;
  // Spaces, tabs and line breaks end a run, and so does everything from U+2000 on, such as Chinese or Japanese, which is written without spaces.
  public static readonly unbrokenSpaceCode: number = 0x20;
  public static readonly unbrokenWideCode: number = 0x2000;
}
