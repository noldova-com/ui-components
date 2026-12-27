/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Names a page's sections, one after the other: a heading's own words, and -1, -2 for a name that is taken. The outline and the search name the same
// headings with it, so a result leads to its own heading.
export class SiteDocsFragments {
  private static readonly NOT_IN_NAME: RegExp = /[^\p{L}\p{M}\p{N}\p{Pc} -]/gu;
  private static readonly SPACE: RegExp = / /gu;
  private static readonly SEPARATOR: string = "-";
  private static readonly FALLBACK: string = "section";
  private static readonly FIRST_SUFFIX: number = 1;

  private readonly taken: Set<string>;

  // The page's own anchor, which its link past the header uses, is no section's.
  public constructor(contentId: string) {
    this.taken = new Set([contentId]);
  }

  public take(title: string): string {
    const fragment = SiteDocsFragments.freeOf(SiteDocsFragments.of(title), t => this.taken.has(t));
    this.taken.add(fragment);
    return fragment;
  }

  public static of(title: string): string {
    const name = title.toLowerCase().replace(SiteDocsFragments.NOT_IN_NAME, String()).replace(SiteDocsFragments.SPACE, SiteDocsFragments.SEPARATOR);
    return name === String() ? SiteDocsFragments.FALLBACK : name;
  }

  public static freeOf(name: string, isTaken: (name: string) => boolean): string {
    let free = name;
    for (let suffix = SiteDocsFragments.FIRST_SUFFIX; isTaken(free); suffix++)
      free = `${name}${SiteDocsFragments.SEPARATOR}${suffix}`;
    return free;
  }
}
