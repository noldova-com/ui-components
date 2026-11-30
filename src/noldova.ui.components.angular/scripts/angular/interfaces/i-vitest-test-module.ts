/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IVitestTestChildren } from "./i-vitest-test-children.ts";
import type { IVitestTestProject } from "./i-vitest-test-project.ts";

// The part of a Vitest test file the stuck test reporter reads.
export interface IVitestTestModule {
  readonly type: "module";
  readonly id: string;
  readonly moduleId: string;
  readonly relativeModuleId: string;
  readonly project: IVitestTestProject;
  readonly children: IVitestTestChildren;
}
