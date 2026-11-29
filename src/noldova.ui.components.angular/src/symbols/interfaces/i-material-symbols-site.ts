/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Where a site keeps what its subset of the symbol font needs, each path relative to its root.
export interface IMaterialSymbolsSite {
  readonly root: string;
  readonly code: string;
  readonly moreCode: readonly string[];
  readonly styles: string;
  readonly fonts: string;
  readonly licenses: string;
  readonly fontsAddress: string;
  readonly kitGlyphs: string;
  readonly names: readonly string[];
  readonly wholeFontParts: readonly string[];
}
