/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IVitestTestProject } from "./i-vitest-test-project.ts";

// The part of a Vitest test file's specification the stuck test reporter reads, before the file is queued.
export interface IVitestTestSpecification {
  readonly moduleId: string;
  readonly project: IVitestTestProject;
}
