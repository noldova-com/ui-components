/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class LinkReferenceAddressPart {
  public readonly subject: string;
  public readonly part: string;
  public readonly href: string | null;

  public constructor(subject: string, part: string, href: string | null) {
    this.subject = subject;
    this.part = part;
    this.href = href;
  }
}
