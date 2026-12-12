/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { EventEmitter, type Signal, type WritableSignal, signal } from "@angular/core";

import { ShellRunState } from "../enums/shell-run-state.js";
import type { ICodeBlockSource } from "../interfaces/i-code-block-source.js";
import type { IShellRunTarget } from "../interfaces/i-shell-run-target.js";
import { MarkdownCodeSourceResources } from "./markdown-code-source.resources.js";
import type { ShellRun } from "./shell-run.js";

// What a Markdown document's code view gives the code block's behavior: its source, in Markdown, wrapped, never streaming and never
// run, so nothing listens to its run.
export class MarkdownCodeSource implements ICodeBlockSource {
  public readonly code: Signal<string>;
  public readonly language: Signal<string | null> = signal(MarkdownCodeSourceResources.markdownLanguage).asReadonly();
  public readonly wrapped: WritableSignal<boolean> = signal(true);
  public readonly streaming: Signal<boolean> = signal(false).asReadonly();
  public readonly runnable: Signal<boolean> = signal(false).asReadonly();
  public readonly runState: Signal<ShellRunState> = signal(ShellRunState.Idle).asReadonly();
  public readonly run: IShellRunTarget = new EventEmitter<ShellRun>();

  public constructor(code: Signal<string>) {
    this.code = code;
  }
}
