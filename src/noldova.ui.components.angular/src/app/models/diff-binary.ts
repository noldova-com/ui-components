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
    for (const [subject, value] of [[DiffBinaryResources.diffBinaryMessageSubject, message], [DiffBinaryResources.diffBinaryNoteSubject, note],
      [DiffBinaryResources.diffBinaryDetailSubject, detail]] as const)
      if (!Object.isNull(value) && String.isNullOrWhitespace(value))
        throw new DiffException(Resources.formatDiffTextEmpty(subject));
    super([], message);
    this.note = note;
    this.detail = detail;
  }
}
