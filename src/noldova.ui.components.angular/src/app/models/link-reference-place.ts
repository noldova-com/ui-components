/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class LinkReferencePlace {
  public readonly name: string;
  public readonly number: string | null;
  public readonly words: readonly (readonly string[])[];

  public constructor(name: string, number: string | null, words: readonly (readonly string[])[]) {
    this.name = name;
    this.number = number;
    this.words = words;
  }
}
