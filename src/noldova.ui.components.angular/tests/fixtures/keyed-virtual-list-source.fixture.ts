/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListSourceFixture } from "./virtual-list-source.fixture";

// A source whose items keep their key, their first two words, in another form, such as "item 5" and "item 5 short".
export class KeyedVirtualListSourceFixture extends VirtualListSourceFixture {
  public override keyOf(item: string): string {
    return item.split(" ").slice(0, 2).join(" ");
  }
}
