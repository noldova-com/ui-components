/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/site-strip.js";
import { exampleFiles } from "@docs-generated/examples/site-strip-item-marks-example.js";

import { GallerySiteStripComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-site-strip.component.js";
import { SiteStripItemMarksExampleComponent } from "../../components/site-strip-item-marks-example/site-strip-item-marks-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { SiteStripItemPageResources } from "./site-strip-item-page.resources.js";

export class SiteStripItemPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(SiteStripItemPageResources.title, SiteStripItemPageResources.componentName, [
    new DocsExample(SiteStripItemPageResources.exampleTitle, SiteStripItemMarksExampleComponent, exampleFiles)
  ], GallerySiteStripComponent, kitDocument, SiteStripItemPageResources.keys, SiteStripItemPageResources.roles);
}
