# Menu item

**Scope:** The kit's menu item: its default geometry, the text role it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

## Default geometry

1.625rem minimum high: a fill `--nol-row-height`, 1.5rem, high, 0.25rem from the menu's sides and inset 0.0625rem, half of `--nol-row-gap`, above and below, so two filled rows stand 0.125rem apart, while the rows themselves meet and the pointer never crosses space between them; 0.5rem text padding; 1rem icon; 0.5rem icon gap; a row without an icon keeps the icon's space, so every label lines up; `--nol-row-radius`, 0.25rem, corners; a submenu row ends with a 1rem chevron at the row's end, pointing toward the end side, where its submenu opens; 1px separator with 0.3125rem spacing.
A row with a description shows it as a second line under the label, at the label's start, muted and in the label size, `--nol-text-label`, and grows to fit both lines with 0.25rem above and below them inside its fill; rows without one keep their height.
A row with a detail, such as a folder's full path, shows it as a line under the label and any description, at the label's start, in the monospace font at the small text size, `--nol-text-small`, and grows to fit it as it does for a description.
On a row with a description or a detail, the icon, value, key, check mark and chevron sit on the label's line, centered on it, not across the row; the detail runs under them to the row's end, while the description stays clear of them, as before.
A row's note, such as Main, is a plain word 0.5rem after its label and before any tag, in the label size, `--nol-text-label`, on the label's line, and keeps the row's height.
A row's tag, such as Recommended, is a status chip 0.5rem after its label, centered on the label's line, and keeps the row's height.
A lead projected as `[nolMenuItemLead]`, such as a small avatar, takes the icon's place at its start edge, 0.5rem before the label, centered on the row; a small avatar, 1.5rem, fills the height of a row of one line, so neighboring rows' avatars stand the gap between two rows, 0.125rem, apart; every label in the menu still lines up.
No margin of its own: its reset to none weighs nothing, so a rule that places it from outside holds whatever order the page loaded the stylesheets in.

## Text role

Panel.

## Surface and behavior

Hover, keyboard-active and open-submenu rows fill; the current row, which the owner marks with `aria-current="true"`, uses the selected fill; one of a set of choices is a radio row and an on/off setting a checkbox row, each ending with a 1rem check mark while checked and keeping its space while not, so the menu's width doesn't change with the choice; labels don't wrap; a row that runs a command with a key shows the key's label, muted, at the row's end, where every row's key, check mark and chevron end at one edge, at least 2rem after the row's own label, in every menu; disabled rows are dimmed, in `GrayText` under forced colors, focusable and inoperable.
Under forced colors the current row is `HighlightText` on `Highlight`, and a disabled current row is `GrayText` on `Canvas` inside a 1px `GrayText` outline, which its keyboard focus outline replaces; a spinner in the lead slot draws its arc and ring in `HighlightText` on the current row, and a `Highlight` arc on a `GrayText` ring on a disabled one, as [progress](progress.md) says.
A row's description is muted and read with its label; its detail is muted, stays on one line, and is read with its label after the description.
A row's value, such as the chosen model on a submenu row, is muted, sits at the row's end before its key, check mark or chevron, is read with its label, and takes the row's text color while the row is current; a label too long for the menu is cut before the value.
A row's note is muted, never wraps, and is read right after its label; a label too long for its row is cut before it.
A row's tag is read right after its label and any note; type-ahead matches the label alone.
A label too long for its row is cut before the tag, and the tag, which never wraps, ends with an ellipsis only once the label is gone, so it stays clear of the row's trailing part.
A label, description or detail too long for the menu ends with an ellipsis and shows its full text in a tooltip while the pointer rests on it, only while it is cut; the tooltip stands beside the menu, level with the text, as the one for the keys does, and below the text only when neither side of the menu has room.
On a row that opens a submenu, a cut text's tooltip never covers the submenu: for the pointer and the keys alike it opens on the menu's other side, and below the text, no further than the menu's edge, only when that side has no room.
A row the app gives a tooltip of its own shows that one instead, under the pointer and while the keys rest on it, whichever of its texts are cut, so the app's tooltip should say what a cut text leaves out; shown for the keys, it hides while a submenu of the menu is open, and under the pointer it stays beside a submenu the row opens; one that is disabled, or shows only while the row's texts are cut, leaves the row's tooltips as they are.
While the keys rest on a row whose label, description or detail is cut, one tooltip beside the menu, level with the row, shows the label, the description and the detail, joined by commas, so every cut text can be read without a pointer; it leaves the tag out, as a select's option tooltip does. The first Escape hides it and leaves the menu open, and the next closes the menu. It hides while a submenu of the row's menu is open, even one opened on hover. A focus from code, as when a menu the keys opened focuses its first row, counts as the keys' while the last input was a key, as for a dialog's focus; a click, or a focus from code after a pointer press, shows none.
A row with `isKeepingMenuOpen`, such as a checkbox row that sets something for the menu's other rows, runs by a click, Enter or Space and leaves the menu open, with the focus on the row and its check mark following the app's value; any other row closes the whole menu.
