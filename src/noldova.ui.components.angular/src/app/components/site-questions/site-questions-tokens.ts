/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { InjectionToken } from "@angular/core";

import { SiteQuestionsResources } from "./site-questions.resources.js";

// The name a list's questions give their details, so opening one closes the one open before; each list has its own.
export class SiteQuestionsTokens {
  public static readonly group: InjectionToken<string> = new InjectionToken<string>(SiteQuestionsResources.groupToken);

  private static count: number = 0;

  public static nextGroup(): string {
    SiteQuestionsTokens.count += 1;
    return `${SiteQuestionsResources.groupPrefix}${String(SiteQuestionsTokens.count)}`;
  }
}
