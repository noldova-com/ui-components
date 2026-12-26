/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class SiteDocsPage {
  public readonly title: string;
  public readonly path: string;
  public readonly text: string;

  public constructor(title: string, path: string, text: string) {
    this.title = title;
    this.path = path;
    this.text = text;
  }

  public get link(): string {
    return `/${this.path}`;
  }
}
