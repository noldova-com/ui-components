/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { SiteQuestionsResources } from "./site-questions.resources.js";

// The name a list's questions give their details, so opening one closes the one open before; each list has its own. The questions
// look it up by their list, so the list needs no providers: their resolver would come into the start of an app whose lazy page shows the list.
export class SiteQuestionsGroups {
  private static readonly names: WeakMap<object, string> = new WeakMap();
  private static count: number = 0;

  public static nameOf(list: object): string {
    const known = SiteQuestionsGroups.names.get(list);
    if (!Object.isUndefined(known))
      return known;
    SiteQuestionsGroups.count += 1;
    const name = `${SiteQuestionsResources.groupPrefix}${String(SiteQuestionsGroups.count)}`;
    SiteQuestionsGroups.names.set(list, name);
    return name;
  }
}
