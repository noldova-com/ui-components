/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ArgumentException } from "@noldova/context.exceptions";

import { FontChoice } from "../enums/font-choice.js";
import { TypographySizing } from "../enums/typography-sizing.js";
import type { Typography } from "../models/typography.js";
import { TypographyResources } from "../models/typography.resources.js";
import { TypographyPainterResources } from "./typography-painter.resources.js";

export class TypographyPainter {
  public static paint(element: HTMLElement, typography: Typography, sizing: TypographySizing = TypographySizing.Pixels): void {
    if (sizing === TypographySizing.Relative && element !== element.ownerDocument.documentElement)
      throw new ArgumentException(TypographyPainterResources.relativeTypographyOutsideRoot, "element");
    const style = element.style;
    if (sizing === TypographySizing.Relative) {
      style.setProperty(TypographyPainterResources.fontSizeProperty, `${100 * typography.rootSize / TypographyResources.defaultRootSize}%`);
      style.setProperty(TypographyPainterResources.messageSizeVariable, `${typography.messageSize / typography.rootSize}rem`);
      style.setProperty(TypographyPainterResources.codeSizeVariable, `${typography.codeSize / typography.rootSize}rem`);
    }
    else {
      style.setProperty(TypographyPainterResources.fontSizeProperty, `${typography.rootSize}px`);
      style.setProperty(TypographyPainterResources.messageSizeVariable, `${typography.messageSize}px`);
      style.setProperty(TypographyPainterResources.codeSizeVariable, `${typography.codeSize}px`);
    }
    style.setProperty(TypographyPainterResources.messageScaleVariable, String(typography.messageScale));
    style.setProperty(TypographyPainterResources.panelScaleVariable, String(typography.rootSize / TypographyResources.defaultRootSize));
    style.setProperty(TypographyPainterResources.sansFontVariable, typography.interfaceFont === FontChoice.System ? TypographyPainterResources.systemSansFonts : TypographyPainterResources.noldovaSansFonts);
    style.setProperty(TypographyPainterResources.monoFontVariable, typography.codeFont === FontChoice.System ? TypographyPainterResources.systemMonoFonts : TypographyPainterResources.noldovaMonoFonts);
  }

  public static erase(element: HTMLElement): void {
    const style = element.style;
    for (const name of [TypographyPainterResources.fontSizeProperty, TypographyPainterResources.messageSizeVariable, TypographyPainterResources.codeSizeVariable,
      TypographyPainterResources.messageScaleVariable, TypographyPainterResources.panelScaleVariable, TypographyPainterResources.sansFontVariable,
      TypographyPainterResources.monoFontVariable])
      style.removeProperty(name);
  }
}
