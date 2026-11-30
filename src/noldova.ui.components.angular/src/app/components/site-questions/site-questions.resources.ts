/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

export class SiteQuestionsResources {
  public static readonly groupToken: string = "SiteQuestionsGroup";
  public static readonly groupPrefix: string = "nol-site-questions-";
  public static readonly openAttribute: string = "open";

  // The open questions of the list with the given name.
  public static openInGroup(group: string): string {
    return `details[data-nol-site-questions="${group}"][open]`;
  }
}
