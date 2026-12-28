# Address bar

**Scope:** The kit's address bar: its default geometry, the text role it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

## Default geometry

As wide as its owner makes it; the field fills the bar.
The field is a one-line [text field](text-field.md)'s box: 1.5rem minimum high, a 1px border, a small radius, with the tab's side inset, 0.125rem, inside its border; the history icon button sits at its end, inside it, and with `canBrowse` a Browse for a folder [icon button](icon-button.md) follows it there, as large and at once after it, so the field ends with both.
Segments are drawn 1.25rem high, as the icon buttons in the field are, and a click reaches them over the field's whole height, 1.5rem, with the field padding, 0.375rem, at each side and the small radius; a segment's icon, 1rem, is `space-1` before its name.
A segment is at most `--nol-address-bar-segment-width` (16rem) wide, its name cut with an ellipsis past that.
A chevron is 1rem wide and as high as a segment, between each two segments.
After the last segment the rest of the field is a click target that starts editing; the bar keeps at least `--nol-address-bar-gap` (1.5rem) of it before the history button while segments fold.
When the segments don't fit, the leading ones fold, fewest first, into a More icon button at the field's start, followed by the last folded segment's chevron; the current segment is never folded, and when it alone doesn't fit it is cut with an ellipsis.
Editing, the field holds an input whose text starts the field padding inside the border, as a text field's.
The list under the field is the [completion list](completion-list.md), as wide as the field, its start on the field's start and its top the tab's side inset below the field.

## Borders

The `border` input names the field's border while the bar shows its segments, each a look from the theme's tokens; more looks can come without changing these.
`AddressBarBorder.Default`, the default, is the input's border, as above.
`AddressBarBorder.None` suits a bar in a panel's header, which frames it already: the field has no visible border, as the [text field](text-field.md)'s quiet look has none, and no fill, so the segments sit flat in the header.
The border keeps its width, transparent, so the segments, the chevrons and the field's height stay where they are with the default border.
A segment or chevron under the pointer still takes the toolbar hover fill, and one the keyboard focused its accent outline.
Editing, the field takes its box back whatever its border: the input fill, the focus border and the error border.
Under forced colors every border is the default one.

## Dropdown radius

The `dropdownRadius` input names the corner radius of the list the field opens under itself, and of its "No recent folders" box, a `DropdownRadius` look as the [completion list](completion-list.md#radius)'s `radius` takes; the bar passes it on to the list.
`DropdownRadius.Large`, the default, keeps the list's large radius; `DropdownRadius.Small` matches the field's own small radius, for a list that sits right under it.
The segments' menus keep the menu's own radius.

## Text role

Panel, in the input's text color, or with `canEdit` false the earlier segments muted and the current one in `text-strong`; chevrons in `icon-color`; the rest of an active choice's label after the typed text muted.
The list's active row takes the list's active fill, `list-active`, with `list-active-text` on its label, icon and Remove button; a row under the pointer takes the hover fill.
A recent location's Remove button is named "Remove", the path, then "from history".

## Surface and behavior

Input tokens for the field; a segment or chevron under the pointer, or a chevron whose menu is open, takes the toolbar hover fill; one the keyboard focused has a 1px accent outline inside its edge, a solid 2px `Highlight` one under forced colors.
While editing, the field has the focus border; while the app reports an error, the error border, and under forced colors a dashed `CanvasText` one.

At rest the bar is a toolbar, named by its `label`, of a button per segment, the last marked `aria-current="location"`, with a chevron button between each two, named "Folders in" and the earlier segment's name.
A segment's tooltip is its full path, and a click on it reports `navigated` with that path.
One tab stop sits on the current segment, or on the item the focus last left; Left and Right move it across the More button, the segments and the chevrons, swapped in a right-to-left layout, and Home and End move it to the first and the last.
A chevron opens a [menu](menu.md) of its segment's children, which the app's `childrenOf` gives: until they come a disabled row, empty but for a small spinner after a second and named Loading for screen readers, with no highlight while it holds the focus, then a row per child, the one on the path checked; a disabled No folders row when there are none or the promise rejects.
The menu takes the focus as it opens, on the Loading row until the rows come, then on the row on the path or the first one, unless the focus has left the menu meanwhile; Escape closes it at any time, with the focus back on the chevron.
An answer that comes after another chevron opened is dropped.
While its menu is open the chevron turns down.
The More button's menu lists the folded segments nearest first, each with its icon, or a folder's.
A row of either menu reports `navigated` with its path.

`edit()`, a click after the last segment, or the history button turns the bar into its field: a combobox, named by the bar's `label`, holding the current path, selected and focused.
The kit binds no window-wide keys: the app binds Ctrl+L, Alt+D and Cmd+L to `edit()`, as file managers do.
Called while the bar is its field already, `edit()` keeps the typed text, selects it and closes the list.
Each change of the text reports `queryChange`, so the app can give the typed folder's matching children as `suggestions`, full paths.
The list shows the suggestions, each with a folder icon, then the recent locations, from `history`, that start with the typed text, ignoring case, under a Recent group label, each with a history icon and removable; each label's part after the typed text's last separator, `/` or `\`, is in the emphasis weight.
Down and Up move the active choice, wrapping at the ends, and open the list when it is closed; the choice stays active while others come or go around it, none is once it is gone, and the one after it is once the person removed it from the history; the rest of the active choice's label shows muted after the typed text while the input isn't scrolled.
Tab completes the active choice into the field and reports `queryChange`; with none active, Tab moves on.
Enter reports `navigated` with the active choice, or with the typed text, and puts the segments back with the focus on the current one; a blank text goes nowhere.
Delete on an active recent location reports `historyRemoved`; on a suggestion it does nothing.
A click on a choice goes to it, and a click on a recent location's Remove button reports `historyRemoved`.
Escape closes the list, though an Escape that hides the active row's tooltip does only that; with no list on the screen, as when nothing matches the typed text, it puts the segments back with the focus on the current one, and the focus leaving the field puts them back too, whether it leaves from the typed path or from the history or Browse button inside the field, by Tab, Shift+Tab or a click; moving between the typed path and those buttons keeps the edit.
Each time the field closes, `editingEnded` reports once whether the edit was cancelled: false on Enter, just before `navigated`, and true on the Escape that puts the segments back or when the focus leaves; an Escape that only closes the list reports nothing.
Content marked `nolAddressBarLead` sits at the field's start, before the segments and the typed path, such as a button for a menu of drives and places.
With `keepsFocus` false, Enter and Escape leave the focus where the app puts it on `editingEnded`, such as on the list of the folder it opens, rather than on the current segment; it is true by default.
The history button, inside the field's end, lists every recent location, newest first and each removable, and points up while that list is open; with no history, a status row of the list's look says No recent folders, muted, its text where the rows' labels start, after a blank icon column.
The button keeps the focus in the field when pressed.

While `error` is set, the bar edits the path it last reported, with the error border, the input marked `aria-invalid`, and the app's message in a [field message](field-message.md) below the field, which describes the input.
The app clears the error on `queryChange` or once it navigates.

`canBrowse` shows a Browse for a folder icon button after the history button, next in the keyboard order, which reports `browsed` for the app to open the system's folder picker.

## Read-only

With `canEdit` false, the bar shows a path the person goes along but doesn't type, such as a file's path in a panel header.
Its folders' names are muted and the current segment's name is in `text-strong`, so the file or folder it names reads first.
It has no history button and no Browse, even with `canBrowse`.
`edit()`, a click after the last segment and `error` open no field, and the room after the last segment keeps the default cursor.
The segments fold into More against the field's end, with no room kept for the buttons or the click target.
Segments, chevrons, their menus and More work as at rest, each reporting `navigated`.
Turning `canEdit` off while editing puts the segments back and reports `editingEnded` as cancelled.
It is true by default.
