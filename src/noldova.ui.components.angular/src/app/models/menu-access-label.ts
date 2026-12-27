/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

export class MenuAccessLabel {
  public readonly before: string;
  public readonly letter: string;
  public readonly after: string;

  private constructor(before: string, letter: string, after: string) {
    this.before = before;
    this.letter = letter;
    this.after = after;
  }

  public static of(label: string, accessLetter: string | null): MenuAccessLabel {
    const letters = [...label];
    const index = Object.isNull(accessLetter) ? -1 : letters.findIndex(t => t.toLocaleLowerCase() === accessLetter.toLocaleLowerCase());
    return index < 0
      ? new MenuAccessLabel(label, String.empty, String.empty)
      : new MenuAccessLabel(letters.slice(0, index).join(String.empty), letters.slice(index, index + 1).join(String.empty), letters.slice(index + 1).join(String.empty));
  }
}
