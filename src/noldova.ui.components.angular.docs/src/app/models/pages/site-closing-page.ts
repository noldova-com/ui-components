/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/site-parts.js";
import { exampleFiles } from "@docs-generated/examples/site-closing-download-example.js";

import { GallerySiteClosingComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-site-closing.component.js";
import { SiteClosingDownloadExampleComponent } from "../../components/site-closing-download-example/site-closing-download-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { SiteClosingPageResources } from "./site-closing-page.resources.js";

export class SiteClosingPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(SiteClosingPageResources.title, SiteClosingPageResources.componentName, [
    new DocsExample(SiteClosingPageResources.exampleTitle, SiteClosingDownloadExampleComponent, exampleFiles)
  ], GallerySiteClosingComponent, kitDocument, SiteClosingPageResources.keys, SiteClosingPageResources.roles);
}
