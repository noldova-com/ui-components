/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { TreeComponent, TreeNode } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-tree-spacing-example",
  imports: [TreeComponent],
  templateUrl: "./tree-spacing-example.component.html",
  styleUrl: "./tree-spacing-example.component.css"
})
export class TreeSpacingExampleComponent {
  protected readonly nodes: readonly TreeNode[] = [
    new TreeNode("Open files", "Open files", "folder").withSpacing("2rem", "0.5rem"),
    new TreeNode("Readme", "Readme", "description"),
    new TreeNode("Notes", "Notes", "description"),
    new TreeNode("Plan", "Plan", "description")
  ];
}
