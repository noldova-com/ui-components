/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { LayerDescriptionsResources } from "./layer-descriptions.resources.js";

// The descriptions the CDK keeps at the end of the page, copied to the layer: an element there can name only what its own document holds.
export class LayerDescriptions {
  private readonly layer: Document;
  private readonly page: Document;
  private readonly changes: MutationObserver = new MutationObserver(() => this.copy());
  private copies: readonly Element[] = [];

  public constructor(layer: Document, page: Document) {
    this.layer = layer;
    this.page = page;
  }

  public start(): void {
    this.changes.observe(this.page.body, { childList: true });
    this.copy();
  }

  public stop(): void {
    this.changes.disconnect();
    this.clear();
  }

  private copy(): void {
    this.clear();
    const kept = [...this.page.querySelectorAll(LayerDescriptionsResources.descriptionsSelector)];
    this.copies = kept.map(t => this.layer.importNode(t, true));
    this.layer.body.append(...this.copies);
    kept.forEach(t => this.changes.observe(t, LayerDescriptionsResources.descriptionChanges));
  }

  private clear(): void {
    this.copies.forEach(t => t.remove());
    this.copies = [];
  }
}
