/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/site-parts.js";
import { exampleFiles } from "@docs-generated/examples/site-card-features-example.js";

import { GallerySiteCardsComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-site-cards.component.js";
import { SiteCardFeaturesExampleComponent } from "../../components/site-card-features-example/site-card-features-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { SiteCardPageResources } from "./site-card-page.resources.js";

export class SiteCardPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(SiteCardPageResources.title, SiteCardPageResources.componentName, [
    new DocsExample(SiteCardPageResources.exampleTitle, SiteCardFeaturesExampleComponent, exampleFiles)
  ], GallerySiteCardsComponent, kitDocument, SiteCardPageResources.keys, SiteCardPageResources.roles);
}
