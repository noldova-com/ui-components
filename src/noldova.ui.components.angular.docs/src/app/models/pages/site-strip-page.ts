/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/site-strip.js";
import { exampleFiles as namesFiles } from "@docs-generated/examples/site-strip-names-example.js";

import { GallerySiteStripComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-site-strip.component.js";
import { SiteStripNamesExampleComponent } from "../../components/site-strip-names-example/site-strip-names-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { SiteStripPageResources } from "./site-strip-page.resources.js";

export class SiteStripPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(SiteStripPageResources.title, SiteStripPageResources.componentName, [
    new DocsExample(SiteStripPageResources.namesTitle, SiteStripNamesExampleComponent, namesFiles)
  ], GallerySiteStripComponent, kitDocument, SiteStripPageResources.keys, SiteStripPageResources.roles);
}
