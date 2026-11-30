/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { DocsKey } from "../docs-key.js";
import { CodeBlockPageResources } from "./code-block-page.resources.js";

// A website's code block draws and behaves as the code block does, so it takes the same keys and roles.
export class SiteCodeBlockPageResources {
  public static readonly title: string = "Site code block";
  public static readonly componentName: string = "SiteCodeBlockComponent";
  public static readonly exampleTitle: string = "A website's install command, to wrap or copy";
  public static readonly keys: readonly DocsKey[] = CodeBlockPageResources.keys;
  public static readonly roles: readonly string[] = CodeBlockPageResources.roles;
}
