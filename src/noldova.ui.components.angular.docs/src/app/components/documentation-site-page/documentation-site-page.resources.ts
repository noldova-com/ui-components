/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DocsKey } from "../../models/docs-key.js";

export class DocumentationSitePageResources {
  public static readonly typescriptLanguage: string = "typescript";
  public static readonly setupTitle: string = "Set up";
  public static readonly setupText: string = "The parts need `@angular/router`, and these providers in the site's application config. The site loads `styles/site.css` and, after it, `styles/site-docs.css` with the kit's own styles.";
  public static readonly setupCode: string = [
    "providers: [",
    "  provideRouter(SiteDocsSiteExampleComponent.routes, withComponentInputBinding()),",
    "  provideMarkdown(),",
    "  provideCodeHighlighting()",
    "]"
  ].join("\n");
  public static readonly exampleText: string = "The shell fills a whole window and follows its scroll, so this page shows a site's code and not the site.";
  public static readonly componentNames: readonly string[] = ["SiteDocsComponent", "SiteDocsPageComponent"];
  public static readonly keys: readonly DocsKey[] = [
    new DocsKey("Arrow Down", "In the search, moves to the next result, and opens the list again after Escape."),
    new DocsKey("Arrow Up", "In the search, moves to the previous result."),
    new DocsKey("Enter", "In the search, opens the chosen result, and on the Pages button opens or closes the menu."),
    new DocsKey("Escape", "Closes the search's results, then clears its text; in the open menu of a narrow window, closes it and returns the focus to the Pages button.")
  ];
  public static readonly roles: readonly string[] = [
    "The menu is a navigation landmark named Pages, its groups' names level-2 headings and the shown page's link marked aria-current=\"page\".",
    "The Pages button says whether the menu is open and which element it controls; choosing a page there moves the focus to the page's title.",
    "The search is a combobox named Search the docs, and its results a listbox whose chosen option it names as its active descendant.",
    "The list On this page is a navigation landmark named by its label, and the section being read is marked aria-current=\"location\"."
  ];
}
