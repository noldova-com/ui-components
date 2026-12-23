/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Injectable } from "@angular/core";

// The advance ratio the last laid out code block measured, which is the same for every block of the page. A light text takes it for its code, whose
// letters then stand where the full block draws them.
@Injectable({ providedIn: "root" })
export class CodeAdvance {
  public ratio: string | null = null;
}
