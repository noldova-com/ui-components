/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { it } from "vitest";

// An import that never settles, so the file never collects its test.
await new Promise<never>(() => undefined);

it("is never collected", () => undefined);
