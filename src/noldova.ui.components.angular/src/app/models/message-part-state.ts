/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { Signal, TemplateRef } from "@angular/core";

import type { MessageBlock } from "./message-block.js";

// What a message works out for all of its parts.
export class MessagePartState {
  public readonly isStreaming: Signal<boolean>;
  public readonly isGradual: Signal<boolean>;
  public readonly isFromEnd: Signal<boolean>;
  public readonly canCollapse: Signal<boolean>;
  public readonly entering: Signal<ReadonlySet<MessageBlock>>;
  public readonly slotTemplates: Signal<ReadonlyMap<string, TemplateRef<unknown>>>;

  public constructor(isStreaming: Signal<boolean>, isGradual: Signal<boolean>, isFromEnd: Signal<boolean>, canCollapse: Signal<boolean>,
    entering: Signal<ReadonlySet<MessageBlock>>, slotTemplates: Signal<ReadonlyMap<string, TemplateRef<unknown>>>) {
    this.isStreaming = isStreaming;
    this.isGradual = isGradual;
    this.isFromEnd = isFromEnd;
    this.canCollapse = canCollapse;
    this.entering = entering;
    this.slotTemplates = slotTemplates;
  }
}
