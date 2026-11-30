/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/site-repository.js";
import { exampleFiles as cardFiles } from "@docs-generated/examples/site-repository-card-example.js";

import { GallerySiteRepositoryComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-site-repository.component.js";
import { SiteRepositoryCardExampleComponent } from "../../components/site-repository-card-example/site-repository-card-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { SiteRepositoryPageResources } from "./site-repository-page.resources.js";

export class SiteRepositoryPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(SiteRepositoryPageResources.title, SiteRepositoryPageResources.componentName, [
    new DocsExample(SiteRepositoryPageResources.cardTitle, SiteRepositoryCardExampleComponent, cardFiles)
  ], GallerySiteRepositoryComponent, kitDocument, SiteRepositoryPageResources.keys, SiteRepositoryPageResources.roles);
}
