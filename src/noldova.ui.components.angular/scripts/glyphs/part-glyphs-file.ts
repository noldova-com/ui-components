/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// The package's glyphs.json: for each part the kit exports, by its class name, the sorted glyphs it can draw, and the same for each model it
// exports that holds glyphs.
export class PartGlyphsFile {
  public readonly parts: Readonly<Record<string, readonly string[]>>;
  public readonly models: Readonly<Record<string, readonly string[]>>;

  public constructor(parts: Readonly<Record<string, readonly string[]>>, models: Readonly<Record<string, readonly string[]>>) {
    this.parts = parts;
    this.models = models;
  }
}
