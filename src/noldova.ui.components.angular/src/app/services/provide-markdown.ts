/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type EnvironmentProviders, inject, makeEnvironmentProviders, provideEnvironmentInitializer } from "@angular/core";

import type { IMarkdownOptions } from "../interfaces/i-markdown-options.js";
import { MarkdownViewTokens } from "../models/markdown-view-tokens.js";
import { MarkdownParser } from "./markdown.parser.js";

export function provideMarkdown(options: IMarkdownOptions = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: MarkdownViewTokens.parser, useExisting: MarkdownParser },
    options.preload ? provideEnvironmentInitializer(() => void inject(MarkdownParser).parserAsync()) : []
  ]);
}
