/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/site-header.js";
import { exampleFiles } from "@docs-generated/examples/site-header-product-example.js";

import { GallerySiteHeaderComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-site-header.component.js";
import { SiteHeaderProductExampleComponent } from "../../components/site-header-product-example/site-header-product-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { SiteHeaderPageResources } from "./site-header-page.resources.js";

export class SiteHeaderPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(SiteHeaderPageResources.title, SiteHeaderPageResources.componentName, [
    new DocsExample(SiteHeaderPageResources.exampleTitle, SiteHeaderProductExampleComponent, exampleFiles)
  ], GallerySiteHeaderComponent, kitDocument, SiteHeaderPageResources.keys, SiteHeaderPageResources.roles);
}
