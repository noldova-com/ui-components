/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { DiffException } from "../exceptions/diff.exception.js";
import { Resources } from "../../resources.js";
import { DiffBinaryResources } from "./diff-binary.resources.js";
import { DiffContent } from "./diff-content.js";

export class DiffBinary extends DiffContent {
  public readonly note: string | null;
  public readonly detail: string | null;

  public constructor(message: string = DiffBinaryResources.diffBinaryText, note: string | null = null, detail: string | null = null) {
    if (String.isNullOrWhitespace(message))
      throw new DiffException(Resources.formatDiffTextEmpty(DiffBinaryResources.diffBinaryMessageSubject));
    if (!Object.isNull(note) && String.isNullOrWhitespace(note))
      throw new DiffException(Resources.formatDiffTextEmpty(DiffBinaryResources.diffBinaryNoteSubject));
    if (!Object.isNull(detail) && String.isNullOrWhitespace(detail))
      throw new DiffException(Resources.formatDiffTextEmpty(DiffBinaryResources.diffBinaryDetailSubject));
    super([], message);
    this.note = note;
    this.detail = detail;
  }
}
