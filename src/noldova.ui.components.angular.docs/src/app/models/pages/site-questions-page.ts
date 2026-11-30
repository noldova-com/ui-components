/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/site-questions.js";
import { exampleFiles as listFiles } from "@docs-generated/examples/site-questions-list-example.js";

import { GallerySiteQuestionsComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-site-questions.component.js";
import { SiteQuestionsListExampleComponent } from "../../components/site-questions-list-example/site-questions-list-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { SiteQuestionsPageResources } from "./site-questions-page.resources.js";

export class SiteQuestionsPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(SiteQuestionsPageResources.title, SiteQuestionsPageResources.componentName, [
    new DocsExample(SiteQuestionsPageResources.listTitle, SiteQuestionsListExampleComponent, listFiles)
  ], GallerySiteQuestionsComponent, kitDocument, SiteQuestionsPageResources.keys, SiteQuestionsPageResources.roles);
}
