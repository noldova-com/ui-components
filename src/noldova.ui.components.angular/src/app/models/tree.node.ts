/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IconName } from "./icon-name.js";

export class TreeNode {
  public readonly id: string;
  public readonly label: string;
  public readonly icon: IconName | null;
  public readonly children: readonly TreeNode[];
  public readonly startsOpen: boolean;
  public readonly rowHeight: string | null;
  public readonly gapAfter: string | null;

  public constructor(id: string, label: string, icon: IconName | null = null, children: readonly TreeNode[] = [], startsOpen: boolean = false,
    rowHeight: string | null = null, gapAfter: string | null = null) {
    this.id = id;
    this.label = label;
    this.icon = icon;
    this.children = children;
    this.startsOpen = startsOpen;
    this.rowHeight = rowHeight;
    this.gapAfter = gapAfter;
  }

  public static open(id: string, label: string, icon: IconName | null, children: readonly TreeNode[]): TreeNode {
    return new TreeNode(id, label, icon, children, true);
  }

  public withChildren(children: readonly TreeNode[]): TreeNode {
    return new TreeNode(this.id, this.label, this.icon, children, this.startsOpen, this.rowHeight, this.gapAfter);
  }

  public withSpacing(rowHeight: string | null, gapAfter: string | null): TreeNode {
    return new TreeNode(this.id, this.label, this.icon, this.children, this.startsOpen, rowHeight, gapAfter);
  }

  public contains(id: string): boolean {
    return this.id === id || this.children.some(t => t.contains(id));
  }

  public get isBranch(): boolean {
    return this.children.length > 0;
  }

  public get startOpenBranches(): readonly TreeNode[] {
    return [...this.startsOpen && this.isBranch ? [this] : [], ...this.children.flatMap(t => t.startOpenBranches)];
  }
}
