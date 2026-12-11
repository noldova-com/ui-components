/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class LinkReferenceCardResources {
  public static readonly linkReferenceNumberPattern: RegExp = /^[#!]\d+$/u;
  public static readonly linkReferenceLocationSeparator: string = " ";
  public static readonly linkReferenceWordPattern: RegExp = /\s+/u;
  public static readonly linkReferencePathPattern: RegExp = /(?<=\/)(?=.)/u;
}
