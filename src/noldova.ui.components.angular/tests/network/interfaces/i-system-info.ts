/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// The part of Chromium's answer to SystemInfo.getInfo that names its command line.
export interface ISystemInfo {
  readonly commandLine: string;
}
