/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { Signal } from "@angular/core";

import type { TextSpan } from "../models/text-span.js";

// What a Markdown document gives its marks: its source, the spans of it that changed, its variables' names, the element that shows
// it now, if any, and whether that element shows the source as written or drawn.
export interface IMarkdownMarksSource {
  readonly text: Signal<string>;
  readonly changes: Signal<readonly TextSpan[]>;
  readonly variables: Signal<readonly string[]>;
  readonly shown: Signal<HTMLElement | null>;
  readonly isSource: Signal<boolean>;
}
