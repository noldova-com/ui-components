/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// The part of the Chrome DevTools Protocol's Network.requestWillBeSent event that names the process that sent the request.
export interface INetworkRequestEvent {
  readonly requestId: string;
}
