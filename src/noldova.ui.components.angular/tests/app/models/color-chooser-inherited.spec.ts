/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ArgumentException } from "@noldova/context.exceptions";

import { ColorChooserInherited } from "../../../src/app/models/color-chooser-inherited";

describe("ColorChooserInherited", () => {
  it("keeps its label, a swatch's name or a custom color, and its icon, with no color or icon unless given", () => {
    const swatch = new ColorChooserInherited("Team's color", "teal", "groups");
    const custom = new ColorChooserInherited("Team's color", "#3a7d44");
    const plain = new ColorChooserInherited("Team's color");

    expect([[swatch.label, swatch.color, swatch.icon], [custom.color, custom.icon], [plain.color, plain.icon]])
      .toEqual([["Team's color", "teal", "groups"], ["#3a7d44", null], [null, null]]);
  });

  it("refuses a blank label or a color that is neither a swatch's name nor #RRGGBB, naming the one refused and saying why", () => {
    const refused = (create: () => ColorChooserInherited): string | null => {
      try {
        create();
        return null;
      } catch (error) {
        return error instanceof ArgumentException ? `${error.parameterName}: ${error.message}` : "other";
      }
    };

    expect([refused(() => new ColorChooserInherited(" ")), refused(() => new ColorChooserInherited("Team's color", "chartreuse"))].map(t => t?.split(":")[0]))
      .toEqual(["label", "color"]);
    expect(refused(() => new ColorChooserInherited("Team's color", "chartreuse"))).toContain("chartreuse\" is neither");
  });
});
