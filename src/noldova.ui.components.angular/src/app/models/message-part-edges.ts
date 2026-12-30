/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { MessageResources } from "../components/message/message.resources.js";
import { DomType } from "./dom-type.js";

export class MessagePartEdges {
  public readonly isShown: boolean;
  public readonly startsInCode: boolean;
  public readonly endsInCode: boolean;
  public readonly endsInPicture: boolean;

  private constructor(isShown: boolean, startsInCode: boolean, endsInCode: boolean, endsInPicture: boolean) {
    this.isShown = isShown;
    this.startsInCode = startsInCode;
    this.endsInCode = endsInCode;
    this.endsInPicture = endsInPicture;
  }

  public static of(element: Element): MessagePartEdges {
    const run = element.querySelector(MessageResources.messageRunContentSelector);
    return new MessagePartEdges([...element.childNodes].some(t => !DomType.is(t, Comment)), MessagePartEdges.isAt(run, MessageResources.messageCodeEdgeSelector, false),
      MessagePartEdges.isAt(run, MessageResources.messageCodeEdgeSelector, true), MessagePartEdges.isAt(run, MessageResources.messagePicturedEdgeSelector, true));
  }

  private static isAt(run: Element | null, selector: string, atEnd: boolean): boolean {
    let edge = run;
    while (!Object.isNull(edge) && !edge.matches(selector))
      edge = atEnd ? edge.lastElementChild : edge.firstElementChild;
    return !Object.isNull(edge);
  }
}
