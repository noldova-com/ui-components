/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ShellRun } from "../models/shell-run.js";

// Where a code block's Run goes: a component's output, or an emitter no one listens to for a block that never runs.
export interface IShellRunTarget {
  emit(run: ShellRun): void;
}
