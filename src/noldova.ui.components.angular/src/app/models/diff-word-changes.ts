/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { DiffSide } from "../enums/diff-side.js";
import { DiffChange } from "./diff-change.js";
import { DiffWordChangesResources } from "./diff-word-changes.resources.js";

export class DiffWordChanges {
  public static readonly none: DiffWordChanges = new DiffWordChanges([], []);

  public readonly oldChanges: readonly DiffChange[];
  public readonly newChanges: readonly DiffChange[];

  private constructor(oldChanges: readonly DiffChange[], newChanges: readonly DiffChange[]) {
    this.oldChanges = oldChanges;
    this.newChanges = newChanges;
  }

  public static of(oldText: string, newText: string, lengthLimit: number = DiffWordChangesResources.diffWordLengthLimit): DiffWordChanges {
    if (Math.max(oldText.length, newText.length) > lengthLimit)
      return DiffWordChanges.none;
    const oldWords = [...oldText.matchAll(DiffWordChangesResources.diffWordPattern)];
    const newWords = [...newText.matchAll(DiffWordChangesResources.diffWordPattern)];
    const kept = DiffWordChanges.keptOf(oldWords.map(t => t[0]), newWords.map(t => t[0]));
    if (Object.isNull(kept))
      return DiffWordChanges.none;
    const [oldKept, newKept] = kept;
    const keptInk = DiffWordChanges.inkOf(oldWords.filter((_, index) => oldKept.has(index)).map(t => t[0]).join(String.empty));
    const ink = DiffWordChanges.inkOf(oldText) + DiffWordChanges.inkOf(newText);
    if (ink === 0 || 2 * keptInk < DiffWordChangesResources.diffWordSimilarity * ink)
      return DiffWordChanges.none;
    return new DiffWordChanges(DiffWordChanges.changesOf(oldWords, oldKept, DiffSide.Old), DiffWordChanges.changesOf(newWords, newKept, DiffSide.New));
  }

  // The words both texts keep, as the longest run of words they share in order: the words they start and end with alike, and between
  // them a table of the longest shared runs, or nothing when that table would pass its cell limit.
  private static keptOf(oldWords: readonly string[], newWords: readonly string[]): readonly [ReadonlySet<number>, ReadonlySet<number>] | null {
    let first = 0;
    while (first < oldWords.length && first < newWords.length && oldWords[first] === newWords[first])
      first++;
    let last = 0;
    while (last < oldWords.length - first && last < newWords.length - first &&
      oldWords[oldWords.length - 1 - last] === newWords[newWords.length - 1 - last])
      last++;
    const oldMiddle = oldWords.length - first - last;
    const newMiddle = newWords.length - first - last;
    if ((oldMiddle + 1) * (newMiddle + 1) > DiffWordChangesResources.diffWordCellLimit)
      return null;
    const width = newMiddle + 1;
    const lengths = new Uint16Array((oldMiddle + 1) * width);
    const lengthAt = (row: number, column: number): number => lengths[row * width + column] as number;
    for (let row = oldMiddle - 1; row >= 0; row--)
      for (let column = newMiddle - 1; column >= 0; column--)
        lengths[row * width + column] = oldWords[first + row] === newWords[first + column]
          ? lengthAt(row + 1, column + 1) + 1
          : Math.max(lengthAt(row + 1, column), lengthAt(row, column + 1));
    const oldKept = new Set<number>();
    const newKept = new Set<number>();
    for (let index = 0; index < first; index++) {
      oldKept.add(index);
      newKept.add(index);
    }
    let oldIndex = 0;
    let newIndex = 0;
    while (oldIndex < oldMiddle && newIndex < newMiddle)
      if (oldWords[first + oldIndex] === newWords[first + newIndex]) {
        oldKept.add(first + oldIndex++);
        newKept.add(first + newIndex++);
      }
      else if (lengthAt(oldIndex + 1, newIndex) >= lengthAt(oldIndex, newIndex + 1))
        oldIndex++;
      else
        newIndex++;
    for (let index = 0; index < last; index++) {
      oldKept.add(oldWords.length - 1 - index);
      newKept.add(newWords.length - 1 - index);
    }
    return [oldKept, newKept];
  }

  private static changesOf(words: readonly RegExpExecArray[], kept: ReadonlySet<number>, side: DiffSide): readonly DiffChange[] {
    const changes: DiffChange[] = [];
    words.forEach((word, index) => {
      if (kept.has(index))
        return;
      const end = word.index + word[0].length;
      const last = changes.at(-1);
      if (!Object.isUndefined(last) && last.end === word.index)
        changes[changes.length - 1] = new DiffChange(last.start, end, side);
      else
        changes.push(new DiffChange(word.index, end, side));
    });
    return changes;
  }

  private static inkOf(text: string): number {
    return text.replace(DiffWordChangesResources.diffSpacePattern, String.empty).length;
  }
}
