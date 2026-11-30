/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/site-parts.js";
import { exampleFiles } from "@docs-generated/examples/site-section-copy-example.js";

import { GallerySiteSectionComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-site-section.component.js";
import { SiteSectionCopyExampleComponent } from "../../components/site-section-copy-example/site-section-copy-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { SiteSectionPageResources } from "./site-section-page.resources.js";

export class SiteSectionPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(SiteSectionPageResources.title, SiteSectionPageResources.componentName, [
    new DocsExample(SiteSectionPageResources.exampleTitle, SiteSectionCopyExampleComponent, exampleFiles)
  ], GallerySiteSectionComponent, kitDocument, SiteSectionPageResources.keys, SiteSectionPageResources.roles);
}
