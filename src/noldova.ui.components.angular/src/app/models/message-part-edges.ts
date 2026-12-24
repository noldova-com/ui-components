/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { MessageResources } from "../components/message/message.resources.js";

export class MessagePartEdges {
  public readonly isShown: boolean;
  public readonly startsInCode: boolean;
  public readonly endsInCode: boolean;

  private constructor(isShown: boolean, startsInCode: boolean, endsInCode: boolean) {
    this.isShown = isShown;
    this.startsInCode = startsInCode;
    this.endsInCode = endsInCode;
  }

  public static of(element: Element): MessagePartEdges {
    const run = element.querySelector(MessageResources.messageRunContentSelector);
    return new MessagePartEdges([...element.childNodes].some(t => !(t instanceof Comment)), MessagePartEdges.isCodeAt(run, false), MessagePartEdges.isCodeAt(run, true));
  }

  private static isCodeAt(run: Element | null, atEnd: boolean): boolean {
    let edge = run;
    while (!Object.isNull(edge) && !edge.matches(MessageResources.messageCodeEdgeSelector))
      edge = atEnd ? edge.lastElementChild : edge.firstElementChild;
    return !Object.isNull(edge);
  }
}
