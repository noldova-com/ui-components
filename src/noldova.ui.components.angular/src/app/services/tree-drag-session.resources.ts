/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class TreeDragSessionResources {
  public static readonly treeItemSelector: string = "[role=treeitem]";
  public static readonly treeHoverOpenDelay: number = 500;
  public static readonly treeGhostOffset: number = 12;
  public static readonly treeScrollStep: number = 8;
  public static readonly treeScrollInterval: number = 16;
  // At a zoom the browser rounds an area's height, its content and how far it is scrolled each for itself, so a fully scrolled one reads up to 1.25 pixels
  // short of its end.
  public static readonly treeScrollEndSlack: number = 2;
  public static readonly treeDropEdge: number = 0.25;
  public static readonly scrollOverflow: RegExp = /auto|scroll/u;
}
