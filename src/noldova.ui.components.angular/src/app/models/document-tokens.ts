/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT, InjectionToken, inject } from "@angular/core";

import type { ICanvasContexts } from "../interfaces/i-canvas-contexts.js";
import type { IEditCommands } from "../interfaces/i-edit-commands.js";
import type { IImageLoads } from "../interfaces/i-image-loads.js";
import type { IWindowFocus } from "../interfaces/i-window-focus.js";
import { BrowserCanvasContexts } from "../services/browser-canvas-contexts.js";
import { BrowserImageLoads } from "../services/browser-image-loads.js";
import { DocumentTokensResources } from "./document-tokens.resources.js";

export class DocumentTokens {
  public static readonly editCommands: InjectionToken<IEditCommands> =
    new InjectionToken<IEditCommands>(DocumentTokensResources.editCommandsToken, { providedIn: "root", factory: () => inject(DOCUMENT) });

  public static readonly windowFocus: InjectionToken<IWindowFocus> =
    new InjectionToken<IWindowFocus>(DocumentTokensResources.windowFocusToken, { providedIn: "root", factory: () => inject(DOCUMENT) });

  public static readonly canvasContexts: InjectionToken<ICanvasContexts> =
    new InjectionToken<ICanvasContexts>(DocumentTokensResources.canvasContextsToken, { providedIn: "root", factory: () => new BrowserCanvasContexts() });

  public static readonly imageLoads: InjectionToken<IImageLoads> =
    new InjectionToken<IImageLoads>(DocumentTokensResources.imageLoadsToken, { providedIn: "root", factory: () => new BrowserImageLoads() });
}
