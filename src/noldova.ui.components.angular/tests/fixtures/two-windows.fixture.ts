/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Two windows of which one has the keyboard, or none: a test's frame always shares it with the page, a view above the page doesn't.
export class TwoWindowsFixture {
  private readonly page: Document;
  private readonly layer: Document;

  public constructor(page: Document, layer: Document) {
    this.page = page;
    this.layer = layer;
  }

  public give(to: Document | null): void {
    for (const document of [this.page, this.layer])
      vi.spyOn(document, "hasFocus").mockReturnValue(document === to);
  }

  public static lose(element: Element): void {
    element.dispatchEvent(new FocusEvent("blur"));
    element.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  }
}
