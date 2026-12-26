/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// A press or a move on an element of another document, whose events are of that document's window.
export class LayerPressFixture {
  public static press(element: Element): void {
    const view = LayerPressFixture.viewOf(element);
    const init = LayerPressFixture.at(element);
    element.dispatchEvent(new view.PointerEvent("pointerdown", init));
    const mousedown = new view.MouseEvent("mousedown", init);
    if (element.dispatchEvent(mousedown))
      element.closest<HTMLElement>("button, [tabindex]")?.focus();
    element.dispatchEvent(new view.PointerEvent("pointerup", init));
    element.dispatchEvent(new view.MouseEvent("mouseup", init));
    element.dispatchEvent(new view.PointerEvent("click", init));
  }

  public static moveOver(element: Element): void {
    const view = LayerPressFixture.viewOf(element);
    const init = LayerPressFixture.at(element);
    element.dispatchEvent(new view.PointerEvent("pointermove", init));
    element.dispatchEvent(new view.MouseEvent("mouseenter", { ...init, bubbles: false }));
    element.dispatchEvent(new view.MouseEvent("mousemove", init));
  }

  private static at(element: Element): MouseEventInit {
    const box = element.getBoundingClientRect();
    return { bubbles: true, cancelable: true, composed: true, clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
  }

  private static viewOf(element: Element): Window & typeof globalThis {
    const view = element.ownerDocument.defaultView;
    if (view === null)
      throw new Error("The element's document has no window.");
    return view;
  }
}
