/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { Signal, WritableSignal } from "@angular/core";

import type { ShellRunState } from "../enums/shell-run-state.js";
import type { IShellRunTarget } from "./i-shell-run-target.js";

// The inputs and output a code block component gives the block's behavior.
export interface ICodeBlockSource {
  readonly code: Signal<string>;
  readonly language: Signal<string | null>;
  readonly wrapped: WritableSignal<boolean>;
  readonly streaming: Signal<boolean>;
  readonly runnable: Signal<boolean>;
  readonly runState: Signal<ShellRunState>;
  readonly run: IShellRunTarget;
}
