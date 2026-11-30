/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/site-footer.js";
import { exampleFiles } from "@docs-generated/examples/site-footer-groups-example.js";

import { GallerySiteFooterComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-site-footer.component.js";
import { SiteFooterGroupsExampleComponent } from "../../components/site-footer-groups-example/site-footer-groups-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { SiteFooterPageResources } from "./site-footer-page.resources.js";

export class SiteFooterPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(SiteFooterPageResources.title, SiteFooterPageResources.componentName, [
    new DocsExample(SiteFooterPageResources.exampleTitle, SiteFooterGroupsExampleComponent, exampleFiles)
  ], GallerySiteFooterComponent, kitDocument, SiteFooterPageResources.keys, SiteFooterPageResources.roles);
}
