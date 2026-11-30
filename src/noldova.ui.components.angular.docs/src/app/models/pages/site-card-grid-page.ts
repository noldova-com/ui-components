/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/site-parts.js";
import { exampleFiles } from "@docs-generated/examples/site-card-grid-columns-example.js";

import { GallerySiteCardsComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-site-cards.component.js";
import { SiteCardGridColumnsExampleComponent } from "../../components/site-card-grid-columns-example/site-card-grid-columns-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { SiteCardGridPageResources } from "./site-card-grid-page.resources.js";

export class SiteCardGridPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(SiteCardGridPageResources.title, SiteCardGridPageResources.componentName, [
    new DocsExample(SiteCardGridPageResources.exampleTitle, SiteCardGridColumnsExampleComponent, exampleFiles)
  ], GallerySiteCardsComponent, kitDocument, SiteCardGridPageResources.keys, SiteCardGridPageResources.roles);
}
