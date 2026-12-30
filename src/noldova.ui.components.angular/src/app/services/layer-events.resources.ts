/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DomResources } from "../../dom-resources.js";
import { Resources } from "../../resources.js";

export class LayerEventsResources {
  public static readonly keyEvents: ReadonlySet<string> = new Set([DomResources.keydownEvent]);
  public static readonly focusEvents: ReadonlySet<string> = new Set(["focus", Resources.blurEvent, DomResources.focusInEvent]);
  public static readonly mouseEvents: ReadonlySet<string> = new Set([Resources.mousedownEvent]);
  public static readonly scrollEvents: ReadonlySet<string> = new Set([DomResources.scrollEvent]);
  public static readonly capturedEvents: readonly string[] = ["focus", Resources.blurEvent, Resources.mousedownEvent, "pointerdown", Resources.clickEvent, "auxclick", "contextmenu"];
  public static readonly passiveEvents: readonly string[] = [DomResources.pointerOverEvent, DomResources.pointermoveEvent, DomResources.pointerOutEvent, DomResources.scrollEvent];
  public static readonly bubbledEvents: readonly string[] = [DomResources.keydownEvent, DomResources.focusInEvent];
}
