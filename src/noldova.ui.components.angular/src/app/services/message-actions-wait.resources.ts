/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class MessageActionsWaitResources {
  public static readonly waitDelay: number = 300;
  public static readonly restDelay: number = 150;
  public static readonly pointeroutEvent: "pointerout" = "pointerout";
  public static readonly waitingClass: string = "nol-message-actions-waiting";
  public static readonly heldClass: string = "nol-message-actions-held";
  public static readonly placeSelector: string = ":scope > .nol-message-main > :is(.nol-message-actions, .nol-message-tools)";
}
