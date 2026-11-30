/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class CodeCompiledPatterns extends Map<string, RegExp | Error> {
  public override set(pattern: string, compiled: RegExp | Error): this {
    return compiled instanceof RegExp ? super.set(pattern, compiled) : this;
  }
}
