/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT } from "@angular/common";
import { DestroyRef, Injectable, inject } from "@angular/core";

import "@noldova/context.core";

import { DomType } from "../models/dom-type.js";
import { MotionBeatResources } from "./motion-beat.resources.js";

@Injectable({ providedIn: "root" })
export class MotionBeatService {
  private readonly document: Document = inject(DOCUMENT);
  private readonly placed: WeakSet<Animation> = new WeakSet();
  private pulses: number = 0;

  public constructor() {
    const listener = (event: AnimationEvent): void => this.place(event);
    this.document.addEventListener(MotionBeatResources.animationStartEvent, listener, { capture: true });
    inject(DestroyRef).onDestroy(() => this.document.removeEventListener(MotionBeatResources.animationStartEvent, listener, { capture: true }));
  }

  private place(event: AnimationEvent): void {
    if (!DomType.is(event.target, Element))
      return;
    for (const animation of event.target.getAnimations({ subtree: !String.isNullOrEmpty(event.pseudoElement) }))
      if (DomType.is(animation, CSSAnimation) && animation.animationName === event.animationName && !this.placed.has(animation) && MotionBeatService.isOnBeat(animation)) {
        this.placed.add(animation);
        const tick = Math.floor(Number(this.document.timeline.currentTime) / MotionBeatResources.tick);
        animation.startTime = (tick - this.nextOffset(animation.animationName)) * MotionBeatResources.tick;
      }
  }

  private nextOffset(name: string): number {
    return name === MotionBeatResources.pulseName ? this.pulses++ * MotionBeatResources.pulseStride % MotionBeatResources.pulseTicks : 0;
  }

  private static isOnBeat(animation: CSSAnimation): boolean {
    return animation.playState === "running" && DomType.is(animation.effect, KeyframeEffect) && animation.effect.getTiming().iterations === Infinity
      && animation.effect.getKeyframes().some(t => t.easing.startsWith(MotionBeatResources.steppedEasing));
  }
}
