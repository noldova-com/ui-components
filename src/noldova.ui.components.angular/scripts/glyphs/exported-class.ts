/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type ts from "typescript";

// A class an entry of the kit exports: its exported name, the file that declares it, and whether it is a part, a component, or a model.
export class ExportedClass {
  public readonly name: string;
  public readonly source: ts.SourceFile;
  public readonly isPart: boolean;

  public constructor(name: string, source: ts.SourceFile, isPart: boolean) {
    this.name = name;
    this.source = source;
    this.isPart = isPart;
  }
}
