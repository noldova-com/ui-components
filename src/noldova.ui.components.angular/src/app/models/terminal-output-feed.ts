/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { TerminalOutputLine } from "./terminal-output-line.js";
import { TerminalOutputReader } from "./terminal-output-reader.js";
import { TerminalOutputReaderResources } from "./terminal-output-reader.resources.js";

// Reads a text that grows, such as a running call's output, into terminal lines: a text that holds no escape gives null, and a text
// that starts with the one read before reads only what it adds, so a growing output is never read from its start again.
export class TerminalOutputFeed {
  private reader: TerminalOutputReader | null = null;
  private read: string = String.empty;

  public linesOf(text: string): readonly TerminalOutputLine[] | null {
    if (!text.includes(TerminalOutputReaderResources.terminalOutputEscape)) {
      this.reader = null;
      this.read = String.empty;
      return null;
    }
    if (Object.isNull(this.reader) || !text.startsWith(this.read)) {
      this.reader = new TerminalOutputReader();
      this.read = String.empty;
    }
    const lines = this.reader.append(text.slice(this.read.length));
    this.read = text;
    return lines;
  }
}
