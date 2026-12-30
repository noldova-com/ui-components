/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT, Injectable, inject } from "@angular/core";

import "@noldova/context.core";

import { DomResources } from "../../dom-resources.js";
import { MessageResources } from "../components/message/message.resources.js";
import type { ITimeSource } from "../interfaces/i-time-source.js";
import { ClockTokens } from "../models/clock-tokens.js";
import { DomType } from "../models/dom-type.js";
import { MessageActionsWaitResources } from "./message-actions-wait.resources.js";

// A continuation's actions stand above it, over the message before it, so the pointer can cross that message on its way from the text to them. They wait
// for it while it is beside them, and the message it crosses shows no actions meanwhile, so no two messages ever show theirs for the pointer.
@Injectable({ providedIn: "root" })
export class MessageActionsWait {
  private readonly document: Document = inject(DOCUMENT);
  private readonly timeSource: ITimeSource = inject(ClockTokens.timeSource);
  private waiting: HTMLElement | null = null;
  private held: Element | null = null;
  private listening: AbortController | null = null;
  private stopWait: (() => void) | null = null;
  private stopRest: (() => void) | null = null;
  private top: number = 0;
  private bottom: number = 0;

  public watch(message: HTMLElement): () => void {
    const watching = new AbortController();
    message.addEventListener(MessageActionsWaitResources.pointeroutEvent, t => this.leave(message, t), { signal: watching.signal });
    return () => {
      watching.abort();
      if (this.waiting === message)
        this.end();
    };
  }

  private leave(message: HTMLElement, event: PointerEvent): void {
    const entered = event.relatedTarget;
    if (event.buttons !== 0 || !DomType.is(entered, Element) || message.contains(entered) || !MessageActionsWait.isOwn(message, event.target))
      return;
    const place = message.querySelector(MessageActionsWaitResources.placeSelector)?.getBoundingClientRect();
    if (Object.isUndefined(place) || place.height === 0)
      return;
    this.top = place.top;
    this.bottom = message.getBoundingClientRect().top;
    if (this.isBeside(event))
      this.start(message, entered);
  }

  private start(message: HTMLElement, entered: Element): void {
    this.end();
    this.waiting = message;
    this.listening = new AbortController();
    const options = { capture: true, signal: this.listening.signal };
    this.document.addEventListener(DomResources.pointermoveEvent, t => this.follow(message, t), options);
    this.document.addEventListener(DomResources.scrollEvent, () => this.end(), options);
    this.stopWait = this.timeSource.after(() => this.end(), MessageActionsWaitResources.waitDelay);
    message.classList.add(MessageActionsWaitResources.waitingClass);
    this.cross(entered);
  }

  private follow(message: HTMLElement, event: PointerEvent): void {
    if (!DomType.is(event.target, Element) || message.contains(event.target) || !this.isBeside(event))
      this.end();
    else
      this.cross(event.target);
  }

  // Each move starts the rest anew, so a pointer that stays where it is ends the wait early.
  private cross(entered: Element): void {
    this.stopRest?.();
    this.stopRest = this.timeSource.after(() => this.end(), MessageActionsWaitResources.restDelay);
    this.held?.classList.remove(MessageActionsWaitResources.heldClass);
    this.held = entered.closest(MessageResources.messageSelector);
    this.held?.classList.add(MessageActionsWaitResources.heldClass);
  }

  private end(): void {
    this.listening?.abort();
    this.stopWait?.();
    this.stopRest?.();
    this.held?.classList.remove(MessageActionsWaitResources.heldClass);
    this.waiting?.classList.remove(MessageActionsWaitResources.waitingClass);
    this.waiting = null;
    this.held = null;
  }

  private isBeside(event: PointerEvent): boolean {
    return event.clientY >= this.top && event.clientY < this.bottom;
  }

  // A message inside this one shows actions of its own, so leaving it leaves nothing of this one's to wait for.
  private static isOwn(message: HTMLElement, left: EventTarget | null): boolean {
    return DomType.is(left, Element) && left.closest(MessageResources.messageSelector) === message;
  }
}
