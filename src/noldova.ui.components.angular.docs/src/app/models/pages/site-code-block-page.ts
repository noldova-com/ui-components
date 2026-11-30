/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/code-block.js";
import { exampleFiles } from "@docs-generated/examples/site-code-block-install-example.js";

import { GalleryCodeBlockComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-code-block.component.js";
import { SiteCodeBlockInstallExampleComponent } from "../../components/site-code-block-install-example/site-code-block-install-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { SiteCodeBlockPageResources } from "./site-code-block-page.resources.js";

export class SiteCodeBlockPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(SiteCodeBlockPageResources.title, SiteCodeBlockPageResources.componentName, [
    new DocsExample(SiteCodeBlockPageResources.exampleTitle, SiteCodeBlockInstallExampleComponent, exampleFiles)
  ], GalleryCodeBlockComponent, kitDocument, SiteCodeBlockPageResources.keys, SiteCodeBlockPageResources.roles);
}
