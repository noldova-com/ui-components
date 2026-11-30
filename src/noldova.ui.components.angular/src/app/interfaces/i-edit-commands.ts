/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export interface IEditCommands {
  execCommand(commandId: string, showUI: boolean, value: string): boolean;
}
