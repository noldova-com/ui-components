/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DomFixture } from "./dom.fixture";

// What a copy put on the clipboard, and whether something on the page answered it, or it is left to the browser.
export class CopyAnswer {
  public readonly isAnswered: boolean;
  public readonly text: string;
  public readonly markdown: string;

  public constructor(isAnswered: boolean, text: string = "", markdown: string = text) {
    this.isAnswered = isAnswered;
    this.text = text;
    this.markdown = markdown;
  }

  public static of(event: ClipboardEvent): CopyAnswer {
    const data = DomFixture.present(event.clipboardData);
    return new CopyAnswer(event.defaultPrevented, data.getData("text/plain"), data.getData("text/markdown"));
  }
}
