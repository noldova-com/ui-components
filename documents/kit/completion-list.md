# Completion list

**Scope:** The kit's completion list: its default geometry, the text role it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

## Default geometry

The owner places and sizes the list: the kit sets no position, z-index or width on it, so an owner shows it in an overlay above or below its field, as wide as it chooses.
The menu's box: `menu-padding`, 0.25rem, above and below the rows, a 1px `--nol-menu-border` border and a large radius unless `radius` names another, as in Radius below.
At most twelve rows high with that padding and border, or the owner's `maxHeight` in CSS pixels when that is less, such as the room between its field and the window's edge; more rows scroll inside the list.
Rows as the [menu item](menu-item.md)'s: 1.625rem minimum high, a fill `--nol-row-height`, 1.5rem, high, 0.25rem from the list's sides and inset 0.0625rem, half of `--nol-row-gap`, above and below, so two filled rows stand 0.125rem apart, while the rows themselves meet; 0.5rem text padding; `--nol-row-radius`, 0.25rem, corners.
Each row is its label, then any note in a column at the row's end as wide as the widest note, 0.5rem after the label's column, or `menu-trail-gap`, 2rem, the menu's gap before its keys, once any choice has a description, so the longest description stays clear of the notes: the rows share their columns, so every note starts at the same edge.
A label too long for the row ends with an ellipsis, and its note stays whole.
A choice's description, when it has one, is a line under its label, from the label's start, in the label's column; a description too long for that column is cut to one line with an ellipsis.
Its row is the label's line and the description's taller, with 0.25rem inside its fill above and below, as a described menu item's, with any icon centered on the label's line and any note on that line too, sharing the label's baseline; rows without one keep the menu item's height, and the twelve-row limit counts rows without one, so fewer described rows show before the list scrolls.
A choice's icon, 1rem, comes first, 0.5rem before its label.
A choice's image, such as a site's own icon, stands in the icon's place and size, rounded 0.1875rem, `tab-image-radius`, and fitted whole, with the icon, when it has one, in its place until it loads and when it can't.
Unlike a tab's, the image also shows under forced colors.
A row that takes an image the browser already holds, as when the rows move, shows it at once, without the icon in between.
A removable choice ends with a Remove [icon button](icon-button.md), named by the owner's `removeLabel` from the choice's label or Remove, after any note, its row's end padding the tab's side inset, 0.125rem, so the button's target sits at the row fill's end.
Choices next to each other in the same group sit under the group's label, with the menu's section-label padding, 0.5rem 0.75rem 0.25rem; a group that follows other rows has a line above its label, `--nol-border-width` thick in `--nol-menu-separator`, `--nol-menu-separator-spacing`, 0.3125rem, from the rows around it.

## Radius

The `radius` input names the corner radius of the list's frame, a `DropdownRadius` look from the theme's radius tokens; more looks can come without changing these.
`DropdownRadius.Large`, the default, is `--nol-radius-large`, as above; `Medium` is `--nol-radius-medium` and `Small` is `--nol-radius-small`, such as for a list right under a field with the small radius.
The rows' fills keep the corners all rows have, `--nol-row-radius`, with each of them.

## Text role

Panel; a note muted; a description small, `text-small` (12px) on a 16px line, and muted, in the panel font even when the labels are code; a group's label small, `text-small` (12px) on a 16px line, and muted; a choice's matches, one or several, in the emphasis weight; the labels in the code font when the owner marks them as code, such as names in a code editor.

## Surface and behavior

Menu surface, border and text with the large shadow, as the [menu](menu.md)'s.
The active row and a hovered row take the hover fill, as a hovered menu item does; with `isActiveFilled`, the active row instead takes the list's active fill, `list-active`, with `list-active-text` on its label, icon, note, description and Remove button, while a hovered row keeps the hover fill; under forced colors a hovered row has a dashed 1px `Highlight` outline and the active row a solid 2px one.
The host is the listbox, named by the owner's label, with the owner's id, so the owner's field is a combobox that controls it; each choice is an option, whose name is its label, then a comma and its note when it has one, or its `spokenNote` in the note's place when the owner gives one, for rows whose notes would only repeat each other, and the active one is marked selected; a note has no role of its own; an option with a description is described by it, through `aria-describedby`, so a screen reader reads the active option's description after its name.
The owner keeps the focus in its field, filters the choices, moves the active one with its keys and points the field's `aria-activedescendant` at the active option's id, `<listId>-option-<index>`, which `CompletionListComponent.optionId` gives; the list keeps the active row in view by scrolling itself alone.
A label or description cut short shows its full text in a tooltip while the pointer rests on it, only while it is cut; the tooltip stands beside the list, level with the text, as the one for the active row does, and below the text only when neither side of the list has room.
Each time the owner moves the active choice, the active row, while its label or description is cut, shows one tooltip beside the list, level with the row, with the label and the description joined by a comma, so every cut text can be read without a pointer; the list leaves the note out, as it is never cut.
The tooltip goes when the active choice or the choices change, and the first Escape hides it, marking the Escape handled, so the owner's field closes the list only on the next one.
A click on a row reports its choice, the same instance the owner gave; a press anywhere on the list keeps the focus in the field.
A group is a `group` named by its label, which holds its options; the options' ids still count through the whole list, and choices with no group sit in no group.
A removable choice's Remove button shows on the active row and on a row under the pointer; a click on it reports the choice as removed, not chosen.
Only the pointer reaches the button: it takes no focus and is hidden from screen readers. Each removable option is described as one Delete removes, after any description, and the owner's field removes the active removable choice on Delete.
