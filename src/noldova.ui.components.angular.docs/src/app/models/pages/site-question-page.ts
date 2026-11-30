/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/site-questions.js";
import { exampleFiles } from "@docs-generated/examples/site-question-markup-example.js";

import { GallerySiteQuestionsComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-site-questions.component.js";
import { SiteQuestionMarkupExampleComponent } from "../../components/site-question-markup-example/site-question-markup-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { SiteQuestionPageResources } from "./site-question-page.resources.js";

export class SiteQuestionPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(SiteQuestionPageResources.title, SiteQuestionPageResources.componentName, [
    new DocsExample(SiteQuestionPageResources.exampleTitle, SiteQuestionMarkupExampleComponent, exampleFiles)
  ], GallerySiteQuestionsComponent, kitDocument, SiteQuestionPageResources.keys, SiteQuestionPageResources.roles);
}
