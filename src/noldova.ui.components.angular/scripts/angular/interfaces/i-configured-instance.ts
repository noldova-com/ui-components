/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IConfiguredProvider } from "./i-configured-provider.ts";

// A browser a Vitest configuration names, with a provider of its own when it differs from the configuration's, as Angular's builder gives it for CHROME_BIN.
export interface IConfiguredInstance {
  provider?: IConfiguredProvider | undefined;
}
