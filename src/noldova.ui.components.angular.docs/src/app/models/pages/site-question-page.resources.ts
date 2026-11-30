/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DocsKey } from "../docs-key.js";

export class SiteQuestionPageResources {
  public static readonly title: string = "Site question";
  public static readonly componentName: string = "SiteQuestionComponent";
  public static readonly exampleTitle: string = "Questions with their answers, one with markup in its question";
  public static readonly keys: readonly DocsKey[] = [
    new DocsKey("Enter", "Opens the focused question, closing the one that was open in its list, or closes it."),
    new DocsKey("Space", "Opens or closes the focused question as Enter does.")
  ];
  public static readonly roles: readonly string[] = [
    "Each question is a native disclosure, its question the summary that opens it, read with its expanded state; its chevron is hidden from assistive technology.",
    "A question holding markup of its own leaves question unset and projects an element with the nolSiteQuestionText attribute, read as the summary's text."
  ];
}
