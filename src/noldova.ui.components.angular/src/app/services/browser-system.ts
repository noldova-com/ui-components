/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT, Injectable, inject } from "@angular/core";

import "@noldova/context.core";

import { BrowserSystemResources } from "./browser-system.resources.js";

@Injectable({ providedIn: "root" })
export class BrowserSystem {
  public readonly isApple: boolean = BrowserSystemResources.applePlatform.test(inject(DOCUMENT).defaultView?.navigator.platform ?? String.empty);
}
