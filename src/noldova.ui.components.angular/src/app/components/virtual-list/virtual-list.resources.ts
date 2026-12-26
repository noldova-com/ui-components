/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IconName } from "../../models/icon-name.js";
import { Resources } from "../../../resources.js";

export class VirtualListResources {
  public static readonly virtualListTouchPointerType: string = "touch";
  public static readonly virtualListInputEvents: readonly string[] = ["wheel", "keydown", "pointerdown", "touchstart"];
  public static readonly virtualListOverscan: number = 600;
  // A list that shows its view first draws its overscan after the first frame, this much more in each one. Rows far lower than their estimate leave the
  // view short in each measure of the first frame, so after this many the whole overscan is drawn.
  public static readonly virtualListOpeningStep: number = 150;
  public static readonly virtualListOpeningPasses: number = 4;
  public static readonly virtualListReadAhead: number = 1600;
  // Where its owner allows it, a list reads as far ahead as its reader's scroll passes in this time.
  public static readonly virtualListReadAheadMilliseconds: number = 800;
  // While the reader scrolls, the list draws this many times the next scroll step beyond the view on the side the scroll goes to, when that is further
  // than the overscan, and never further than the farthest, since more rows make each frame later. A step past the longest one with none before it is
  // a jump, whose direction tells nothing of the next. The pace counts the latest steps, few enough to follow a scroll that slows.
  public static readonly virtualListStepsAhead: number = 1.2;
  public static readonly virtualListLongestStep: number = 3000;
  public static readonly virtualListFarthestAhead: number = 3600;
  public static readonly virtualListPaceSteps: number = 8;
  public static readonly virtualListAheadRestMilliseconds: number = 200;
  // A scroll rests only once this many frames in a row showed the view in one place after the wait, as one slow frame can outlast any wait.
  public static readonly virtualListRestFrames: number = 3;
  // The browser can give the page a drag's last step only after the release: the next frame brings it, and the one after it shows its rows.
  public static readonly virtualListReleaseFrames: number = 2;
  // A row first drawn while the reader scrolls faster than the first, in pixels a millisecond, is drawn light, and light rows become full once the scroll
  // is slower than the second or has rested, a few in a frame, so that no frame is late.
  public static readonly virtualListLightFrom: number = 10;
  public static readonly virtualListLightUntil: number = 4;
  public static readonly virtualListSpeedSteps: number = 2;
  public static readonly virtualListLightRestMilliseconds: number = 100;
  public static readonly virtualListFilledPerFrame: number = 4;
  public static readonly virtualListMouse: string = "mouse";
  public static readonly virtualListClickReach: number = 4;
  public static readonly virtualListDragStartEvent: string = "dragstart";
  public static readonly virtualListCopyEvent: "copy" = "copy";
  public static readonly virtualListMenuEvent: "contextmenu" = "contextmenu";
  public static readonly virtualListImageTag: "img" = "img";
  public static readonly virtualListLoading: string = "Loading…";
  public static readonly virtualListFailed: string = "These items couldn't load.";
  public static readonly virtualListRetry: string = "Retry";
  public static readonly virtualListIdPrefix: string = "nol-virtual-list-";
  public static readonly virtualListFollowDistance: number = 120;
  public static readonly virtualListFillsAboveSelector: string = "[data-nol-fills-above]";
  public static readonly virtualListResizesRowSelector: string = "[data-nol-resizes-row]";
  public static readonly virtualListResizesRowLaterSelector: string = `[data-nol-resizes-row="${Resources.resizesRowLater}"]`;
  public static readonly virtualListLineStep: number = 40;
  // Each pass renders the rows its measures reach, counting rows not yet measured at the mean measured height, so rows settle in a few passes;
  // the bound stops rows that change at every check.
  public static readonly virtualListMeasurePasses: number = 16;
  // A tool call's header folds three times at most, and the calls in it can fold after it; the bound stops parts that change at every measure.
  public static readonly virtualListDrawnPasses: number = 8;
  public static readonly virtualListPageFraction: number = 0.875;
  public static readonly virtualListReturnTag: string = "nol-virtual-list-return";
  public static readonly virtualListReturnEvent: string = "nol-virtual-list-return";
  public static readonly virtualListTabIndexAttribute: string = "tabindex";
  public static readonly virtualListRowsEndProperty: string = "--nol-virtual-list-rows-end";
  public static readonly virtualListRowSelector: string = ".nol-virtual-list-slot > .nol-virtual-list-row";
  public static readonly virtualListPressEnds: readonly string[] = ["pointerup", "pointercancel"];
  public static readonly virtualListJumpLabel: string = "Jump to latest";
  public static readonly virtualListJumpGlyph: IconName = "arrow_downward";
  public static readonly virtualListJumpStartGlyph: IconName = "arrow_upward";
  public static formatVirtualListMeasurePassesWarning(passes: number): string {
    return `The virtual list's rows still moved after ${passes} measures within one frame, so this frame may show some of them at estimated places.`;
  }

  public static formatVirtualListRowSelector(index: number): string {
    return `[data-nol-row="${index}"] > .nol-virtual-list-row`;
  }
}
