/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class LayerDescriptionsResources {
  public static readonly descriptionsSelector: string = ".cdk-describedby-message-container";
  public static readonly descriptionChanges: MutationObserverInit = { childList: true, subtree: true, characterData: true };
}
