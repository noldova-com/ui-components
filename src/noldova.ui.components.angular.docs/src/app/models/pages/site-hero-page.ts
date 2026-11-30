/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/site-parts.js";
import { exampleFiles } from "@docs-generated/examples/site-hero-actions-example.js";

import { GallerySiteHeroComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-site-hero.component.js";
import { SiteHeroActionsExampleComponent } from "../../components/site-hero-actions-example/site-hero-actions-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { SiteHeroPageResources } from "./site-hero-page.resources.js";

export class SiteHeroPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(SiteHeroPageResources.title, SiteHeroPageResources.componentName, [
    new DocsExample(SiteHeroPageResources.exampleTitle, SiteHeroActionsExampleComponent, exampleFiles)
  ], GallerySiteHeroComponent, kitDocument, SiteHeroPageResources.keys, SiteHeroPageResources.roles);
}
