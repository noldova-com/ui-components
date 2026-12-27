# Menu bar

**Scope:** The kit's menu bar: its default geometry, the text role it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

## Default geometry

A horizontal strip of menu-bar items; no surface of its own.

## Text role

Accessible name, which the owner gives.

## Surface and behavior

One tab stop, with the arrow keys moving between its items by the bar's own writing direction, so a `dir="rtl"` region inside a left-to-right page swaps Left and Right, in the bar and inside its open menus.
On Windows and Linux, while Alt alone is held, each item that names its access letter underlines it, as [Menu bar item](menu-bar-item.md) says; another key takes the underlines away until Alt is pressed again, another modifier while it is held, and leaving the window too.
The letters also show while an item has the focus from the keyboard, such as after Alt alone in an app that moves the focus to the bar on it, until the focus leaves the bar, also into an open menu, or the mouse presses the bar.
A key pressed while an item has the focus from the mouse shows them too.
macOS shows no letters.
