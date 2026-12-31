# Menu

**Scope:** The kit's menu: its default geometry, the text role it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

## Default geometry

As wide as its widest row: every row shares one lead column, for icons and avatars, so every label starts at one edge, and then has its own label and trailing part, so a long label in one row and a long value in another never add up; or at least the minimum width its owner gives it in rem (`minWidth`, such as 18 for a settings menu), up to the overlay bounds' width less 1rem; large radius unless `radius` names another, as in Radius below; 1px border; 0.25rem vertical padding; section-label padding 0.5rem 0.75rem 0.25rem.

## Radius

The `radius` input of `MenuComponent` names the corner radius of the menu's frame, a `DropdownRadius` look from the theme's radius tokens; more looks can come without changing these.
`DropdownRadius.Large`, the default, is `--nol-radius-large`, as above; `Medium` is `--nol-radius-medium` and `Small` is `--nol-radius-small`, such as for a list right under a field with the small radius.
The rows' fills keep the corners all rows have, `--nol-row-radius`, with each of them.

## Text role

Panel; section labels muted.

## Surface and behavior

Menu surface and large shadow; opens below its trigger, aligned with its start or end, or at the pointer as a context menu, also from the menu key or Shift+F10; kept within the overlay bounds and scrolling under the thin scrollbar when bounded, never sideways; when the window gets shorter, the row with the keyboard focus stays in view, unless the reader has scrolled it away.
A menu that opens under a resting pointer ignores it until the pointer moves, so it neither highlights a row, a row's action or a group action nor opens a submenu by itself.
A row is lit while the pointer is on it, while its submenu is open, or while it has the focus and the keyboard is in use: a menu opened with a key shows its focused row lit at once, and one opened with the mouse or by touch, also from a text field or a terminal, shows none until a key is pressed.
The focus stands on the same row either way, so the first arrow key goes on from there; a modifier key alone lights nothing, and submenus and forced colors follow the same rule.
A submenu opens on hover or Right flush against its menu's end side, its first row level with its trigger row, and flips to the other side at the overlay bounds' edge.
A row that opens a submenu ends with a chevron; with `isShowingChevron` false it leaves the chevron out, so its value or shortcut ends at the row's end padding, as a Zoom row showing the page's zoom does, while it still opens its submenu by the pointer, Enter and the arrow key and still tells screen readers it opens a menu.
A labeled group, `nol-menu-group`, shows its label above its rows in the section-label style and names the group for screen readers; the label takes no focus, and the arrow keys move across the groups' rows as across any rows.
A separator, `nol-menu-separator`, parts two groups of rows by space alone: `--nol-menu-group-gap`, 0.75rem, stands between the last row of one and the first row of the next, where two rows of one group stand `--nol-row-gap`, 0.125rem, apart.
Under forced colors a line `--nol-border-width` thick in the system's text color stands in the middle of that space, which keeps its height.
A separator with no shown row before it or none after it, and one right after another separator, takes no space and is no separator for screen readers either; it follows rows that come, go, hide or show while the menu is open.
Make a group of rows that belong together, such as the ones that close a tab, and keep a row that removes something, such as Delete, apart from the others; a short menu whose rows are all of one kind needs no groups.
Give a group a label, `nol-menu-group`, only when its rows don't say by themselves what they belong to.
A note, `nol-menu-note`, is a short text that is no row, such as what a choice does, or that there is nothing to choose now: muted, in the label size, `--nol-text-label`, on the edge where the rows' labels start, `--nol-space-1` above and below it.
It wraps within the width the rows and the menu's minimum width give and never makes the menu wider; in a menu without rows, also beside another note, a separator or a group's label, it is 14rem wide where the menu has room.
It takes no focus and no hover fill, the arrow keys, Home, End and type-ahead pass over it, and it describes the menu for screen readers; a menu that opens with a note and no rows takes the focus itself, so the note is read, Escape closes the menu, and Left and Right leave it as they leave a row, back to a submenu's row or along a menu bar.
The `aria-describedby` an app writes or binds on the menu stays, and the notes come after it.
A group's action, `button[nol-icon-button][nolMenuGroupAction]` such as Refresh models, sits at the end of its label, on the label's line, its pad's end on the rows' trailing edge, without making the label taller; it is one of the menu's items, which the arrow keys, Home and End reach before the group's rows wherever the template writes it, and type-ahead finds by its label, and a click, Enter or Space runs it and leaves the menu open.
A disabled group action is aria-disabled: it looks disabled and doesn't run, but keeps focus, and the arrow keys still reach it, as a disabled row; so a menu whose action disables itself while it works, such as a refresh, stays open.
A row with actions, `nol-menu-item-row`, holds one row and, at its end, one or more icon buttons, `button[nol-icon-button][nolMenuItemAction]` such as Show in Finder.
The actions always show, on the line of the row's label, `--nol-space-1` apart, the last one's pad ending on the rows' trailing edge, so the actions of several rows stand in columns; the row's texts, value and key end before them.
The whole row has the hover fill while the pointer is on it or on one of its actions, except while the row is disabled, and the action under the pointer has its own fill over it; between two actions a click runs the row.
Each action is one of the menu's items, named by its label, which type-ahead finds by that label: Down moves from a row to its first action, on to the next and then to the next row, and Up moves back the same way.
Right moves from the row to its first action and on to the next, and Left moves back, from the first action to the row, also in a submenu, which Left closes only from the row; Right and Left swap by the writing direction, and a row that opens a submenu still opens it with Right.
A click, Enter or Space runs an action and closes the menu, as a row does; a disabled action is aria-disabled as a disabled row is, and keeps its place.
A row's `note` is a plain word in the muted text, at the label size, right after its label, before any tag, such as Main on the first of several folders; a long label is cut before it.
A group with `maxRows` that has more rows shows only its first `maxRows` rows' height, a row with actions counting as one, and scrolls the rest under its label, with its own scrollbar, while the menu's rows after it stay in view and keep the menu's lead column; a row the arrow keys, Home or End move to scrolls just into view, and a row outside the group leaves its scroll alone.
A group with `maxRows` opens scrolled so its focused row, or else its checked row, is in view, and fits its rows' height in the frame after they resize, never inside the resize callback.
Without `maxRows`, or with no more rows than it, the group shows every row.
A group with `uppercase` shows its label in the uppercase heading look, as an uppercase section header's: `--nol-text-small`, the emphasis weight and `--nol-letter-spacing-caps`, in capitals, in the label's muted color and on its line, so the label and the rows keep their places; the group's accessible name stays the label as written, and under forced colors it keeps the label's look.
A long menu scrolls by putting its rows in a group with `maxRows`.
A menu opened from its trigger takes the focus on its first checked row of its own, not of a submenu, even a disabled one, by any key or the pointer, as a select opens on its selected option; with no row checked, it takes it on its first row, or on its last row when Up opened it, never on a group action or a row's action.
Its owner can name the item it opens on instead, with `[nolMenuOpensOn]` bound true on a row, a row's action or a group action of its own, such as a model menu that opens on Refresh models when the chosen model is gone: the menu opens there by any key, the pointer or the trigger's `openFocusing`, scrolled into view in a group that scrolls, and the arrow keys, Home, End and type-ahead go on from it. A named item wins over the checked row and, when Up opened the menu, over the last row. With several named, the first enabled one in the order the template writes them wins. A mark on an element that isn't a row, a row's action or a group action, such as a span inside a row, names nothing. The named item takes the focus at once, with no other row taking it first. While the named item is disabled or gone, or none is named, the menu opens as above; the gallery's "Trigger that opens on a row past the first group" opens on Large model under a checked Sort by row.
Arrow keys, Home, End and type-ahead move between rows and Enter runs one; Left or Escape closes a submenu back to its row (Right and Left swap by the writing direction of the element the menu opens from, so a `dir="rtl"` region inside a left-to-right page swaps them too), and Escape, Tab or a click outside closes the menu, returning focus to its trigger. An Escape already marked handled, as a tooltip marks the one that hides it, closes nothing, so the first Escape hides a row's tooltip and the next closes the menu.
A right click, the ContextMenu key or Shift+F10 on an editable field inside a context menu's host, a text input, a textarea or editable content, such as a tab's rename field, is the field's own: the trigger opens no menu and neither prevents nor stops the event, so the field keeps its edit menu with Cut, Copy and Paste.
A context menu's host inside another one, such as a row in a group, opens its own menu alone, from a right click and from the keys.
A menu trigger inside a context menu's host, such as a row's More button beside the row's own context menu, keeps its own menu stack: closing either menu returns focus to its own trigger, the row or the button.
A trigger, a context menu's host or a submenu's row, names its menu in `aria-controls` only while the menu is open, and names none once it closes, so it never points at a menu that is gone; `aria-expanded` says whether it is open.
