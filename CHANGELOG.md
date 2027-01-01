# Changelog

**Scope:** What each published version of this repository's packages holds, newest first.

Each version's section is written by the pull request that changes the version, from the pull requests merged since the previous version, as the [README](README.md#releases) says; other pull requests don't edit this file.

## 0.0.147

Every line is about `@noldova/ui.components.angular`.

- A tab can show a second button before its close button, such as one that silences its page. The app gives a `TabButton`, with a glyph, a label and what it says about the tab, in the new input `button`, and hears a press through `buttonPress`. A press doesn't activate, rename or close the tab and doesn't move the focus. The button takes its room from the end of the title, so the title's start, the badge and the close button stay in place. A tab without these inputs looks and works as before (#1107).
- The new input `buttonRoom` keeps the button's room while the button is away, so the tab's width and the next tab stay as they are when it comes and goes. Without it, a tab can grow when the button comes, if the room for its title is too narrow for the button (#1107).
- The tab's button is out of the Tab order, as the close button is, so an app that shows one offers the same command on the keyboard, such as in the tab's context menu (#1107).

## 0.0.146

Every line is about `@noldova/ui.components.angular`.

- A menu opened with the mouse or by touch shows no row lit until a key is pressed or the pointer reaches a row. Before, a right-click over a text field or a terminal lit the first row at once, even a disabled one. The focus stays on the same row, so the first arrow key goes on from there, and a menu opened with a key shows its row lit at once, as before. An app that opens a menu itself, with `openFocusing`, `open` or `openAtPointer`, gets this from the origin or the event it gives (#1096).
- Under forced colors, the row under a pointer that hasn't moved since the menu opened has no outline until the pointer moves (#1096).
- A dialog's buttons end 1.25rem above its lower edge, the same as the space at its sides. Before, it was 0.5rem. This holds for every dialog with buttons, also a large one, whose content is 0.75rem less high for it. A theme that sets `dialog-actions-padding` itself keeps its own value, and dialogs without buttons stay as they are (#1100).
- While a text field, a number field or a text area with a wrong entry has the focus, its red border is twice as thick, inwards, so nothing around it moves. Before, it looked the same with and without the focus. Under forced colors its focus outline shows as before (#1074).
- Under forced colors, a button with `aria-pressed="true"` now looks pressed in every variant, also while it is disabled. Before, it looked the same as one that isn't pressed (#1075).
- Under forced colors, a button with the keyboard focus keeps the outline of its focus while the pointer is on it. Before, the outline of the pointer took its place (#1075).
- A tooltip whose text is the first whole words of the control's own name, such as More on a button named More actions, is no longer added as the control's description, so a screen reader doesn't read it twice. The tooltip still shows as before (#1076).

## 0.0.145

Every line is about `@noldova/ui.components.angular`.

- New part `nol-diff-lines`: the changed lines of one file, without the diff view's bar, file header, group lines and line numbers, for an app that already has a row for each file. The colors reach both edges, and the text starts at the inset the app sets in `--nol-diff-lines-inset`, 1.25rem unless set, with `+` or `-` before it. The inset always leaves room for that sign, also when the app sets a smaller one. Side by side, the app's inset is for the first side, and the second keeps 1.25rem, with the same room for its sign. The whole file is one Tab stop. The diff view now draws its files with this part and looks and works as before (#1088).
- In the diff view, colors of a file's old language, and marked words of a line that lost its counterpart, no longer stay when a file is refreshed with the same lines (#1088).
- A quiet sash shows the same bar as every sash while it is in use: after the pointer rests on it for 300 ms, while it is dragged and while it has the keyboard focus. Before, it showed only its three dots. At rest it still shows nothing, and under forced colors its dots, as before (#1092).
- A popover that opens on hover, and the card of a link reference, close when the pointer goes slowly onto an embedded web page beside them, such as an `iframe`, and stays there. The pointer has 300 ms on such a page to reach the other side, come back or leave the page again. Before, they stayed open for as long as the pointer was on that page. When one of them is replaced by another, a late leave of the closed one no longer closes the new one (#1073).
- While a tab is renamed, it grows and shrinks with the typed name, up to the tab's usual largest width. Before, the field was only as wide as the old title. It is never narrower than a quarter of that largest width (#1086).
- A tab gets no narrower than its icon, badge and close button need, so in a very full row a close button no longer lies on the next tab's icon. A row that is still too narrow overflows, and scrolls where the app lets it. The spaces inside a tab's name show as they were typed, and a line break shows as a space (#1086).

## 0.0.144

Every line is about `@noldova/ui.components.angular`.

- **What an app has to do:** the package now needs `@angular/cdk` 22.3.6. An app that names `@angular/cdk` itself moves it to 22.3.6 together with this version (#1081).
- **What an app with a layer has to do:** an app that gives the kit a layer with `provideOverlayLayer` passes `OverlayLayerUse.Never`, the new fourth argument of `DialogService.open`, for a dialog that holds a web page or another frame. Such a dialog stays in the page; in the layer its frame would load again (#1069).
- In an app with a layer above its native views, dialogs, tooltips, popovers and link cards now open there too while a view covers a part of the window, as menus and lists already do. A dialog brings its dimmed ground over the whole window, moves there and back as the window gets covered and free, and keeps the focus, Tab and Escape working. As it closes, its ground goes at once, without a fade. Without a layer, or while nothing is covered, everything opens in the page as before (#1069).
- A press on a tooltip in the layer closes the tooltip and meets nothing else there, so the app can send it on to what lies under its layer (#1069).
- For a layer of an app's own: `IOverlayLayer.show` and `IOverlayLayerHold.move` get an optional `from`, the box a pane opened from, and `AnchoredOverlay.takeFocus()` lets an open pane take the keyboard from then on. An overlay opened with `OverlayLayerUse.Never`, the default, now brings what it was opened from back to the page; before, it opened below it (#1069).

## 0.0.143

Every line is about `@noldova/ui.components.angular`.

- A click or a turn of the wheel over a tooltip reaches the control beneath it. You can still move the pointer onto the tooltip to keep it open, but you can no longer select its text. The part of a tooltip over an embedded web page still takes pointer events (#1070).
- When a virtual list grows taller while scrolled to the end, it keeps the last rows on screen. Previously, it could remove those rows and draw them again when the browser reported the scroll before the resize (#1077).

## 0.0.142

Every line is about `@noldova/ui.components.angular`.

- A list or menu opened from a field or button in the window's top row lines up with it, also when the page draws that row itself. Before, it was pushed down to the row's lower edge, 8 px at the default sizes. The tooltip and submenu of its first row stay level with that row. What opens from below the row stays below it, as before. `OverlayBoundsService.boundsFor` takes a second, optional argument that measures an element in the window (#1063).
- A sash can be quiet, for panes that only their background colors keep apart: with the new `isQuiet` of `nol-sash`, it shows nothing at rest, and its three dots while the pointer rests on it, while it is dragged and while it has the keyboard focus. The area to grab stays the same. Under forced colors the dots show at rest too. Without it, a sash looks as before (#1064).

## 0.0.141

Every line is about `@noldova/ui.components.angular`.

- A menu row can keep its menu open: with the new `isKeepingMenuOpen` of `nol-menu-item`, a click, Enter or Space runs the row and leaves the menu open, with the focus on the row and its check mark following the app's value. Without it, a row closes the menu as before (#1057).
- A menu can hold a note, the new `nol-menu-note`: a short, muted text that is no row. It starts where the rows' labels start and wraps within their width, the keys pass over it, and it describes its menu for screen readers. A menu that opens with only a note takes the focus itself, so the note is read (#1058).
- Pointing at a quiet tool call no longer changes its title: the arrow of a row that opens keeps its place while it is hidden. A long title therefore ends 18 px earlier than before, also when the pointer is away (#1051).

## 0.0.140

Every line is about `@noldova/ui.components.angular`.

- A canvas with `isFlush` paints no background of its own: the color of the pane it fills shows through it, also when an app draws its window see-through. The toolbar, the hint and the map keep theirs. A pane with a flush canvas now needs a background of its own, such as `--nol-panel`, to look as before (#1045).
- A virtual list that scrolls itself, such as a chat that opens at its end, marks its view as scrolling at once, so the rows it draws are styled once and not twice. When the pointer moves right after such a scroll, the hover actions of the row under it stay (#1043).
- The site header's theme switch offers System first, then Light and Dark; the default and the saved choice stay as they were (#1041).

## 0.0.139

Every line is about `@noldova/ui.components.angular`.

- Icons are softer than the words beside them: `--nol-icon-color` is lighter in the light theme and darker in the dark one, and keeps a contrast of 3:1 or more. An icon takes the text's color while its button or tab is under the pointer, pressed, selected or has its menu open. Where the person asks for more contrast, icons are as strong as the strongest text, and forced colors stay as they were. An icon that an app draws with a color of its own keeps that color; give it `--nol-icon-color` to match (#1036).
- Icons look the same size: the kit ships its own copy of the icon font, with 26 icons drawn a little larger or smaller, each in the same box as before. The font is 0.6 MB, where it was 5.4 MB, and has one weight, grade and optical size: `font-variation-settings` can still fill an icon, but no longer make it bolder. A site with its own small font from Google keeps the old sizes (#1037).

## 0.0.138

Every line is about `@noldova/ui.components.angular`.

- A panel card can paint no background, so what it lies on shows, such as a see-through window: set its `surface` to the new `PanelSurface.Clear`. Its border, corners, text color and clipping stay the same (#1027).
- A tooltip shows each line of its text and of its description on a line of its own, so an app can list a few short lines in one. Before, a line end became a space. Line ends and spaces before and after the text add nothing (#1031).

## 0.0.137

Every line is about `@noldova/ui.components.angular`.

- A tool call can hold only the start of a long output: with the new `hasMoreOutput` of `ToolCall`, its card has Show full output, which shows what the call holds and asks for the rest through `outputRequest`. The rest can come in parts, and grows in the reader's place (#436).
- Markdown source colors more of its marks: those of bold, italic and struck text, of lists, and a link or an image as a whole. The number signs of a heading take the heading's color, and a Markdown document's variables have their own color in its source (#602).
- A place whose content still loads shows no word for it any more. It stays empty for the first second, then a small spinner stands there alone, named only for screen readers. This is so for a tool call's output, a file of the diff view, a list's edge and the address bar's menu of folders (#1012).
- A virtual list draws the rows in its view at once as it opens, also among hidden rows and rows lower than estimated, so a long list shows sooner. Rows in view keep their exact place while rows above them get their height (#1016).
- A feed that follows its end no longer scrolls away from a control that a screen reader or an app focuses above the view (#667).
- For tests: `AppearanceFixture.expectThumbRevealsOnHoverAsync` can no longer freeze the page when a transition has just finished (#1021).

## 0.0.136

Every line is about `@noldova/ui.components.angular`.

- In the row layout, a continuation's actions show above its first line on hover, on a raised background of their own. Before, they covered the end of that line and took the clicks there. On the way up to them, the message before doesn't show its own (#1007).
- A message in the row layout can drop its own padding with `padded` set to false, for a panel or a card that lists messages and spaces them itself (#29).
- Several messages of one author can read as one in the gutter layout: `followsText` starts a continuation one paragraph gap below the text above it, and `followed` goes on the message above (#598).
- A menu bar item takes `accessLetter`, the letter that opens its menu with Alt. On Windows and Linux the bar underlines it while Alt is held or the keyboard is on the bar, and the item names the key for screen readers; the app still opens the menu on the key. The item's own `aria-keyshortcuts` is now an input (#389).
- A checkbox takes `describedBy`, the ids of the elements that describe it, such as its field message, so a screen reader reads them with the box (#333).
- A popover opened from the keyboard stays open while the focus is in a menu or another popover opened from inside it. Before, both closed, so a menu in a card couldn't be used from the keyboard (#997).
- A Markdown view looks its settings up once for each part of its text instead of eight times, so long texts draw with less work. Nothing changes in how the text looks (#1001).

## 0.0.135

Every line is about `@noldova/ui.components.angular`.

- Avatars, a menu's groups and its separators are measured by the window they stand in. Before, a mention list with avatars that opened in the app's layer reported a ResizeObserver loop (#964).
- `nol-site-docs` measures its header after the header has folded, so a window that gets narrower no longer reports a ResizeObserver loop. It also sets the header's height before the page first scrolls to the section its address names (#232).

## 0.0.134

Every line is about `@noldova/ui.components.angular`.

- Terminal output and step rows have their final height at once in a virtual list, so the rows below them no longer move (#751).
- In the address bar, the first Escape ends the edit when no list shows. The choice made with the arrow keys stays the same one when suggestions arrive above it, and calling `edit()` during an edit keeps the typed path (#969).
- A Copy that still waits for its text ends when another message takes its place. Before, the new message could say "Copying message…", and the late text could replace what the person had copied since (#972).
- In quick input, a new query shows its first result again. Before, the list could stay scrolled down, and Enter opened a result nobody could see (#974).
- The menu key and Shift+F10 open only the inner menu when one context menu's host is inside another, as a right click does (#973).
- Tab closes a popover from a group of radio buttons at its end, and Shift+Tab from one at its start (#970).
- The slider reaches a decimal maximum, such as 0.3 with steps of 0.1, and disabling it during a drag ends the drag (#971).
- A documentation site can take its menu, search, pages and outline from the kit: the new entry `@noldova/ui.components.angular/site/docs` has `SiteDocsComponent` and `SiteDocsPageComponent`, and `styles/site-docs.css` their look. It needs `@angular/router`, a new optional peer; an app that doesn't use the entry needs no router (#232).

## 0.0.133

Every line is about `@noldova/ui.components.angular`.

- A row of the completion list can show a picture in its icon's place, such as a site's own icon, with the new `image` of `CompletionChoice`. The icon shows until the picture loads, and stays when it can't (#963).
- A completion row can mark several parts of its label. `CompletionChoice` takes one match or a list, and its `match` is now `matches`, always a list (#963).
- Its `@noldova/context.core` and `@noldova/context.exceptions` peers move from `>=0.0.20 <0.1.0` to `>=0.0.24 <0.1.0`; an app that names them moves them to 0.0.24 with the kit (#896).

## 0.0.132

Every line is about `@noldova/ui.components.angular`.

- In the app's own layer, a menu opens at the right place each time, and so does an app's own pane that opens the same `AnchoredOverlay` again. Before, only the first opening was right, and each later one was off by the place of the one before (#959).

## 0.0.131

Every line is about `@noldova/ui.components.angular`.

- An app can put something still under a list's rows with the new `nolVirtualListUnder`. It shows while the list's scrollbar is dragged and the next rows aren't drawn yet, so the view is never empty then (#952).
- Menus, selects and the lists of the address bar and of mentions can show above something that covers a part of the page, such as a native view. The app gives them a layer of its own with the new `provideOverlayLayer`; without one, nothing changes (#951).
- While a word is composed with an input method, such as one for Japanese, the address bar, the icon chooser's search and the color picker's text field leave its keys to it. Before, the Enter that accepts the word also opened the address (#954).

## 0.0.130

Every line is about `@noldova/ui.components.angular`.

- A tab can be drawn dimmed with the new `dimmed`, for example while its page sleeps. The text it's given, such as "asleep", says why and joins the tab's name for screen readers (#947).

## 0.0.129

Every line is about `@noldova/ui.components.angular`.

- While a person drags the scrollbar of a list, the new `scrollbarDrag` says where the rows in view are, which of them are read and drawn, and where the thumb is. An app can lay its own element over the rows with `nolVirtualListCover`, for example to show something calm until they are read (#943).

## 0.0.128

Every line is about `@noldova/ui.components.angular`.

- An icon button's background is 1.5rem high, as high as the row beside it, instead of 1.375rem. Inside a field, an address bar and the header of a tool call or a diff's file it stays 1.25rem (#937).
- Groups in a menu are parted by space instead of a line. In high contrast the line stays (#935).
- An app can change the gap of a list's Jump to latest button with the new `jumpGap`, without the browser working out every row's style again. `--nol-virtual-list-jump-gap` keeps working for a gap that's set once (#936).

## 0.0.127

Every line is about `@noldova/ui.components.angular`.

- A list with many hidden rows opens with less work, since it no longer draws the rows it hides (#922).
- A list that follows its end no longer moves for a moment when a row above the view, such as a waiting request, is drawn anew (#930).

## 0.0.126

Every line is about `@noldova/ui.components.angular`.

- A long message that grows takes less script time: an update checks only the parts that changed (#923).

## 0.0.125

Every line is about `@noldova/ui.components.angular`.

- A list that shows its view first fills the view in its first frame, also when many of its rows are hidden (#908).

## 0.0.124

Every line is about `@noldova/ui.components.angular`.

- A new part of a long message no longer makes the browser style the whole message again (#913).

## 0.0.123

Every line is about `@noldova/ui.components.angular`.

- A list that draws its view first moves its rows in view by whole pixels as rows come and go (#909).

## 0.0.122

Every line is about `@noldova/ui.components.angular`.

- A list that draws its view first keeps the rows in view at their exact place while it draws the rows above them (#901).
- Revealing a row from a ResizeObserver no longer sets off a loop error in a list that draws its view first (#903).

## 0.0.121

Every line is about `@noldova/ui.components.angular`.

- A virtual list's row reads the end of the last row shown before it, past every hidden row between them, so its space above is right as soon as it shows. Its `previousEnd` was null after a hidden row; it is null now only when no row is shown before it, or that row marks no end (#894, #892).
- When a row's end changes, the next row shown is measured again, also past hidden rows (#894).

## 0.0.120

Every line is about `@noldova/ui.components.angular`.

**To do when you move to it:** a virtual list needs its rows' texts for a copy that spans rows that aren't drawn. Give each row's text through `[nolVirtualRowCopied]`. Without it, such a copy takes nothing, and the list says so; before, it left the undrawn rows out without a word.

- A selection in a virtual list stays when its rows are scrolled away, and Copy gives the text of every selected row, as plain text and Markdown, also of rows that aren't drawn or loaded yet. When a copy can't be whole, nothing is copied and the list says why. An app gives its own words for that with `copyMessages` (#886, #881).
- Two fast clicks on a checkbox or a switch end where they began, also while the window is slow to draw. Code that reads the native box's `checked` right after a click, before the next render, now reads the new state (#889, #888).

## 0.0.119

It has no breaking change.
Every line is about `@noldova/ui.components.angular`.

- A virtual list has a new input, `viewFirst`. With it, the first frame draws only the rows in view, and the others follow over the next four frames, so a long list shows sooner. No row in view moves meanwhile, and any scroll, key or press draws the rest at once. It's off unless an app sets it (#876, #869).
- `provideMarkdown({ preload: true })` loads the Markdown parser as the app starts, so the first text is drawn as Markdown at once. Until the parser is there, a text shows without the marks that are sure to be some, instead of with its raw signs (#873, #870).
- A very long text without a space, such as a picture written into a text, no longer freezes the page. Such a text is drawn without kerning, in the Markdown view and in the fields a person types in (#871, #853, #874).
- A long message is laid out faster while one of its parts changes (#868, #864).
- Styles can read what a message's parts hold: `data-nol-part`, `data-nol-previous`, `data-nol-next` and `data-nol-ends`, from the new `nolMessageSlotKind` for an app's own slots. A style that asks this way is much faster in a long message than one with `:has()` (#872).
- A message in a virtual list has these marks before the list measures its row, so a style that reads them moves no row a frame later (#879, #877).
- A context menu stays where the reader scrolled it when the window changes size as the menu opens (#878, #855).

## 0.0.118

It has no breaking change.

- `@noldova/ui.components.angular`: `nol-markdown-view` has a new input, `fromEnd`. With `gradual` on, a long finished text shows its end at once and fills in above it over the next frames. `nol-message` has it too, for its texts. It's off unless an app sets it (#856, #838).
- `@noldova/ui.components.angular`: while such a text fills in above what shows, a virtual list keeps what is read or pressed where it is (#856, #838).
- `@noldova/ui.components.angular`: a long message no longer checks the gaps between all of its parts after every render, only when a part changed (#863, #859).
- `@noldova/ui.components.angular`: a drag of a virtual list's scrollbar goes on drawing light rows after a pause or a turn, once it was fast. On a slower computer about half as many rows are built in full in a large list (#862, #858).

## 0.0.117

It has no breaking change.

- `@noldova/ui.components.angular`: text copied from a selection in a Markdown text has a blank line after each paragraph and heading, as from most web pages. A text of one paragraph is copied as before (#854, #850).
- `@noldova/ui.components.angular`: a long Markdown text that grows at its end, such as a reply being written, lays out only its last blocks with each new word, not the whole text (#854, #850).
- `@noldova/ui.components.angular`: a menu or popover stays where the reader scrolled it when the window gets shorter at the same moment, or after the focus came back to it (#857, #855).
- `@noldova/ui.components.angular`: a closed context menu no longer stays in memory until its trigger opens the next one (#857, #855).

## 0.0.116

It has no breaking change.

- `@noldova/ui.components.angular`: a `nol-dialog` gives its buttons one order, whatever order the app writes: `nolDialogAction="cancel"` first, `nolDialogAction="main"` last and the others between. A dialog without these marks keeps its order (#846, #844).
- `@noldova/ui.components.angular`: the settings table no longer makes the browser style every table cell on the page again when something else on the page changes (#848, #847).
- `@noldova/ui.components.angular`: a press on the scrollbar's thumb changes nothing in a virtual list any more, so a drag right after a press the browser lost scrolls the list again (#849, #836).

## 0.0.115

- `@noldova/ui.components.angular`: the end of a long text shows much sooner in a `nol-markdown-view` with `gradual` on (#840, #839).
- `@noldova/ui.components.angular`: a fast scroll up through a virtual list no longer makes the rows in view jump after a slow frame, and a jump to a feed's end shows its last row, also when the rows there are taller than estimated (#842, #841).

## 0.0.114

- `@noldova/ui.components.angular`: `nol-markdown-view` has a new input, `gradual`: a long finished text shows its first part at once and the rest over the next frames, so the page keeps answering. It's off unless an app sets it (#830, #829).
- `@noldova/ui.components.angular`: long messages draw faster, since a message's styles no longer look through its text each time something is added to it (#832, #831).
  - A message inside another one stands in its slot directly or at most two elements deep, and a control that keeps its row in sight while it is expanded stands in its place directly or in one element of the app's. An app that nests them deeper takes the elements between out.
- `@noldova/ui.components.angular`: a jump to a long virtual list's start shows its first row, also when the rows there load taller than estimated (#834, #833).

## 0.0.113

- `@noldova/ui.components.angular` (breaking): `ConfigurationTableRowActionsDirective` is now `ConfigurationTableRowActionsComponent`. To migrate, change the name where you import it; templates stay as they are (#823, #770).
  - The buttons now stand in an element of their own inside the actions cell. An app whose styles reach them as the cell's direct children goes through `.nol-configuration-table-row-actions-group`.
- `@noldova/ui.components.angular`: a configuration table draws no lines, and the background of a hovered or open row has round corners and the same gap to the next row as in every list (#823, #760).
- `@noldova/ui.components.angular`: the text and the buttons of a configuration table's row stand on one middle, in both densities and at any text size. In the compact density, a row whose text wraps is 0.1875rem higher (#823, #770).
- `@noldova/ui.components.angular`: a tree's dragged row and its drop line show at their place in browsers without `Element.currentCSSZoom`, such as Chrome 112 and Safari 16.5 (#824, #772).
- `@noldova/ui.components.angular`: a text with many code blocks opens faster, since its code blocks are put in order once and not again for each one (#826, #825).

## 0.0.112

- `@noldova/ui.components.angular`: a virtual list can read further ahead the faster its reader scrolls, with the new input `readAheadMost`, so a fast scroll meets rows that are already read. It's off unless an app sets it (#820, #791).
- `@noldova/ui.components.angular`: a virtual list reaches its end for a script's scroll in a frame that also measures a row, and a hovered icon in a message footer that is always shown has its own color again (#820, #819).
- `@noldova/ui.components.angular`: a completion list's cut label or description shows its tooltip beside the list under the pointer, and no longer over another row, where it took that row's press (#818, #802).

## 0.0.111

- `@noldova/ui.components.angular`: `MarkdownSelection.textOf(range)` gives the Markdown of the text a person selected, over one block or several, and text that isn't rendered Markdown as it is shown (#809, #808).
- `@noldova/ui.components.angular`: `ContextMenuTriggerDirective.open` takes an optional third argument, the element the menu belongs to, for an element without a trigger of its own: it gets the focus back, and the menu closes when something around it scrolls (#809, #808).
- `@noldova/ui.components.angular`: a virtual list keeps a person's scroll that the browser hasn't told it of yet, where it wrote its own older position over it (#807, #800).
- `@noldova/ui.components.angular`: a row in view of a virtual list stays at its exact place as rows above it change their height, where each change could move it by part of a pixel (#815, #811).
- `@noldova/ui.components.angular`: a menu row's cut text keeps its tooltip clear of an open submenu that changes sides (#810, #805).
- `@noldova/ui.components.angular`: a message inside another message's slot shows its actions and time only for the pointer, the focus or an open menu on that message itself, and the message around it no longer shows its own for them (#815, #817).

## 0.0.110

- `@noldova/ui.components.angular`: every row has one height, 1.5rem, one gap, 0.125rem, and one corner, 0.25rem, and buttons and fields are as high as a row. The sizes are the new `--nol-row-height` and `--nol-row-radius` and today's `--nol-row-gap`, with the theme keys `row-height`, `row-radius` and `row-gap` (#777, #763).
  - An app that sets a height such as `--nol-tree-row-height`, `--nol-menu-item-height` or `--nol-button-height` itself keeps its value. Remove it to follow the new size.
  - An app's own rows, bars and headers beside the kit's should take the three sizes above instead of a height of their own.
  - `--nol-row-gap` was 0.25rem. An app that uses it for something other than the gap between rows gives that place a size of its own.
  - `--nol-menu-row-radius`, `--nol-completion-row-radius` and `--nol-mention-row-radius` are gone. Use `--nol-row-radius`.
  - An open section or group header keeps the gap to its first row, and choice rows stand a gap apart. An app that adds a gap in these places removes it.
- `@noldova/ui.components.angular`: a click in the gap between two rows reaches a row in every list (#777, #763).
- `@noldova/ui.components.angular`: a virtual list always loads the rows it draws, so a list with many hidden rows no longer shows a large empty space in place of rows (#796, #794, #797).
- `@noldova/ui.components.angular`: a slow frame in the middle of a fast scroll no longer makes a virtual list drop the rows it read ahead (#788, #785).
- `@noldova/ui.components.angular`: a menu row whose label, description or detail is cut shows its full text in a tooltip beside the menu, no longer over another row (#801, #765).
- `@noldova/ui.components.angular`: a popover can open without moving the focus, with the trigger's new `openWithoutFocus()` (#790, #789).
- `@noldova/ui.components.angular`: in a very fast scroll a virtual list can draw a light form of a row, which an app gives with `nolVirtualRowLight`, and put the full row in its place once the scroll slows down. A list without it works as before (#784, #803, #782, #795).
- `@noldova/ui.components.angular`: `MarkdownLightText` draws a finished Markdown text with plain elements, at the size and place of the full view, for such light rows (#780, #767).
- `@noldova/ui.components.angular`: an open file of a diff without changes, such as a renamed one, no longer has a second line under its header (#777, #763).
- `@noldova/ui.components.angular`: the package now needs `@angular/cdk` 22.3.5. An app that names `@angular/cdk` itself moves it to 22.3.5 together with this version (#793, #792).

## 0.0.109

- `@noldova/ui.components.angular`: a menu row can have action buttons at its end, with the new `nol-menu-item-row` and `nolMenuItemAction`, and a muted word after its label, with `note`. On a row with a description or a detail, the icon stands on the label's line, and the second line is in the label size and muted, in existing menus too (#764, #762).
- `@noldova/ui.components.angular`: a tool call has a third look, `quiet`, for a panel with many calls: a row without a frame, whose input and output scroll by themselves. `inputLines` sets how tall the input grows (#759, #758).
- `@noldova/ui.components.angular`: a tool call can say how it ended after its title, such as "Failed (exit code 1)", with the new input `stateAfterTitle`, for calls that stand among an app's own text rows (#775, #766).
- `@noldova/ui.components.angular`: a tab made wider than its content fills that width with its background and has its close button at the end (#776, #768).
- `@noldova/ui.components.angular`: a completion choice can say a note to a screen reader without showing it, with `spokenNote` (#773, #771).
- `@noldova/ui.components.angular`: a permission card and a tool call have their settled height as soon as a list draws them, so the rows below them no longer move a frame later (#761, #751).
- `@noldova/ui.components.angular`: a feed whose rows all fit its view follows its newest row, so Jump to latest no longer stands there with nothing to jump to, also under a CSS `zoom` (#774, #769).

## 0.0.108

- `@noldova/ui.components.angular`: a virtual list's row no longer keeps the item it showed before the current one in memory, and neither do a tool call's own output, a shell block's output, a diff's lines and actions, or a Markdown text's own images (#755, #754).

## 0.0.107

- `@noldova/ui.components.angular`: a code block, a tool call's code and a diff's lines have their full height as soon as they are drawn, so rows of a virtual list no longer move by a few pixels when one comes into view in a fast scroll (#746, #740).

## 0.0.106

- `@noldova/ui.components.angular`: a virtual list's Jump to latest button takes its distance from the list's edge from `--nol-virtual-list-jump-gap`, also past that edge, and its circle has a border and a shadow that show over any row (#745, #742).
- `@noldova/ui.components.angular`: a hover popover or tooltip closes the previous one when it opens, also when the pointer stopped on its trigger on the way to the first card. Pinned cards, cards held by keyboard focus and parents of nested triggers stay open (#743, #739).
- `@noldova/ui.components.angular`: a permission card shows when a withdrawn request ended, with the new optional input `withdrawnAt`, written as a decision's time is; in a narrow card the time of a withdrawn, allowed or denied request wraps under the outcome's word without the divider (#730, #729).
- `@noldova/ui.components.angular`: a section header's count shows whole or not at all in a narrow dock, never cut to another number, and any other text shows at least about four letters and its ellipsis, or not at all; while either is hidden, the header's tooltip and its description give it (#732, #652).
- `@noldova/ui.components.angular`: the lines of a rule and a table in a Markdown text, and the outline of a Status, Failed or Warning chip, show on every surface, in a bubble and in a selected message too (#733, #657).
- `@noldova/ui.components.angular`: the focus ring of a link in text stands around its letters instead of on them; other controls without padding opt in with the class `nol-text-control` (#737, #604).
- `@noldova/ui.components.angular`: a scrolling menu or popover keeps the row with the keyboard focus in view when the window gets shorter (#738, #377).
- `@noldova/ui.components.angular`: a menu or a context menu that closed no longer keeps the view around its trigger in memory once that view is gone (#734, #610).

## 0.0.105

- `@noldova/ui.components.angular`: a permission card can show an app's own details, such as formatted text, in place of the text ones, with an `ng-template nolPermissionDetails`; they fold behind the same **Show all** (#718, #717).
- `@noldova/ui.components.angular`: a permission card's open details, text or an app's own, take up to 24 lines, up from 12, and at most two fifths of a low window, then scroll with a scroll bar that stays in view. Focus that lands on a folded part opens them (#718).
- `@noldova/ui.components.angular`: in a very fast scroll the virtual list draws the next rows further ahead, up to 3,600 pixels, so a reader meets an empty band for less time (#726).
- `@noldova/ui.components.angular`: a virtual list's source can report an item it now holds in another form, such as without its long texts, with `reportSwapped`: the list takes it for that row without a read and lets the old item go (#728, #727).
- `@noldova/ui.components.angular`: a popover that opens on hover can be pinned with a mouse click, with the trigger's new option `nolPopoverPins`, off by default; a second click, a click outside or Escape closes it (#731, #617).

## 0.0.104

- `@noldova/ui.components.angular`: selecting text across icons and avatars leaves the icons' names and the avatars' initials out, so they aren't copied either; a product sets nothing (#721, #719).
- `@noldova/ui.components.angular`: a button's tooltip hides when that button's own popup or menu opens and stays hidden until it closes, so one press of Escape closes the popup (#716, #715).

## 0.0.103

- `@noldova/ui.components.angular`: the tab's working dot and the spinner move in small steps on one shared beat of 20 ticks a second, so a window with many of them draws about 20 pictures a second rather than one for every frame of the screen (#707, #706).
- `@noldova/ui.components.angular`: `--nol-motion-pulse`, new in `styles/base.css`, is that pulse for a product's own dots, and `none` with reduced motion; a product's own endless animation joins the beat with a `steps(<n>, end)` timing over n × 50 ms (#707).
- `@noldova/ui.components.angular`: a tool call's output with ANSI colors has the same darker background as its input and as any other output, and its colors are lifted to 4.5:1 against that background (#709, #708).

## 0.0.102

- `@noldova/ui.components.angular`: a virtual list asked to show a row reaches it when the rows below the view change size before the list draws the rows above it, rather than stopping where the browser cut the scroll short (#703, #702).
- `@noldova/ui.components.angular`: a row the list was asked to show, whose place the shorter rows below it leave past the end, waits at the end and comes back to its place once they grow again; the view shows rows in every frame meanwhile (#703).

## 0.0.101

- `@noldova/ui.components.angular`: a virtual list keeps the reader's place as a page lands: the rows in view stay where they are when the page comes just before the scroll's event (#699, #694), and when a row grows after the page has settled (#699, #695).
- `@noldova/ui.components.angular`: a feed rests at its end when its last page turns out shorter than estimated (#699, #696).
- `@noldova/ui.components.angular`: a row the list was asked to show stays when another row gets shorter around the reveal, as the feed's end comes near, and when the reader resizes another row by a click. Only the reader's scroll, Jump to latest or a later placement lets go of it (#699).
- `@noldova/ui.components.angular`: a plain list's `isSettled` turns true also while its Tab key row is outside the view and not read yet (#699).

## 0.0.100

- `@noldova/ui.components.angular`: a virtual list keeps the row a reader is on where it was when the content gets shorter as the list measures: rows that render shorter than their estimates, close or are taken out. 0.0.99 could lose it in one more case (#692, #688).
- `@noldova/ui.components.angular`: `MessageText` takes `shown`, for text the reader has been shown already, such as a folded reply's that opens while it is still being written: it shows whole, and only what is written after it reveals (#690, #689).
- `@noldova/ui.components.angular`: rows added to a page no longer restyle every Markdown view on it, so a long chat opens faster. Nothing looks different (#693, #691).

## 0.0.99

- `@noldova/ui.components.angular`: `nol-tool-call` takes `showsState`, true by default. When false, the call shows no status, spinner, running dot, time taken, depth or nested count, and its end isn't announced, for an entry that isn't a call, such as a written note among steps. Its icon, target, actions, Cancel and error stay (#684, #683).
- `@noldova/ui.components.angular`: a virtual list keeps a scroll it didn't make, such as an app's script in an animation frame or the browser bringing an element into view, when a row's measure lands before the scroll's event. Before, it could put the view back where it was (#668, #666).
- `@noldova/ui.components.angular`: the name, the time, a tag's text and an app's own labels in a guttered message's header stand on one baseline, whatever their size, and a tag there takes the small text size. Header content with no text of its own, such as a picture, stands on that baseline unless the app centers it with `align-self: center` (#685, #682).

## 0.0.98

- `@noldova/ui.components.angular`: a virtual list takes a row its source reports as updated from `knownAt` again at once, also while the row's page is being read or after that read failed. Before, such a row kept its old content until the page was read, after a failed read only with Retry (#679, #678).
- `@noldova/ui.components.angular`: `nol-message` takes `timeTooltipSide`, above by default, the side on which the tooltip of the time on its name line, or in a continuation's margin, opens, such as below where messages stand close under other lines (#679, #677).

## 0.0.97

- `@noldova/ui.components.angular`: a virtual list source's `knownAt` gives the rows it already holds, so a page of rows partly held draws those rows at once and keeps them when the rest of the page fails to read (#674, #673).

## 0.0.96

- `@noldova/ui.components.angular`: a virtual list's `isAligning()` says whether a row it revealed is still being aligned as the rows around it are measured, so an owner that holds its reader's place can leave a reveal to finish (#670, #669).

## 0.0.95

- `@noldova/ui.components.angular`: a virtual list whose view has scrolled past every loaded row, as in a fast scroll while the next page is still loading, keeps the nearest loaded row outside the view in place when the page lands, and once the page has settled, it holds a loaded row in the view again. Before, it held a row that hadn't loaded, at its estimated height, so the loaded rows moved by the difference between the estimated and real heights when the page landed. `positionChange` still names the row at the top of the view, with no key while that row hasn't loaded (#660, #661).
- `@noldova/ui.components.angular`: the Angular peers and the `@angular/cdk` dependency move to 22.3.4, and the build tools named in the README to 22.3.2, so an app that uses the kit needs Angular 22.3.4 (#663, #662).

## 0.0.94

- `@noldova/ui.components.angular`: `nol-step-row` is new, a plain row for an agent's step: its icon, `label` and `excerpt` on one line, the arrow right after them, then what its owner marks with `nolStepRowEnd`, and its content below while it is open. As the line narrows, the excerpt gives way first, then the label. With `hasMore` false, a row whose words fit has no arrow and is no button (#649, #647).
- `@noldova/ui.components.angular`: `nol-tool-call` takes `plain`, false by default, which shows a call and its nested calls as such rows instead of a card. A plain row names a state only when the call failed, was denied or was stopped, and its input and output scroll in place, at most `outputLines` lines high. `smallCode`, false by default, makes a plain call's input and output one step smaller, and `dots`, true by default, shows no running dot when false. The card looks and behaves as before (#649, #647).
- `@noldova/ui.components.angular`: `nol-split-text-button` is new, a split button that names its action in words, such as "Queue" or "Stop and send": its `label` and the menu's arrow share one filled shape as high as a filled button. It also takes `disabled`, which makes both halves unavailable, and `busy`, which shows a spinner in place of the label and keeps the size. `nol-split-button` is unchanged (#650, #645).

## 0.0.93

- `@noldova/ui.components.angular`: in `nol-permission-card`'s details, the rest of a line that wraps is indented by 4 characters, so it can't be read as a line of its own. Columns made with tabs stay aligned; in a browser without `text-indent: 4ch hanging`, which ignores it, they may not. Before, a wrapped line went on at the start of the next one (#648).
- `@noldova/ui.components.angular`: the bar beside a quote in a Markdown text takes the text's color at 40%, so it also shows in a message bubble and in a selected message. Before, it had the border color: in dark it disappeared in a bubble, and in light in a selected message. On the page it's a little stronger than before (#656, #653).
- `@noldova/ui.components.angular`: `nol-tab` takes `note`, `null` by default: a text that says what the tab has for the person that can wait. The tab then shows its dot in `--nol-accent`, with `workDot` or without, still, or pulsing while the tab works, and its accessible name ends with the text. A tab that waits for the person keeps its yellow dot or its hand (#644).
- `@noldova/ui.components.angular`: in a scroll faster than 500px a step, a virtual list draws its rows as far ahead as the next step reaches, so the view no longer meets empty space after each step. The first step of a sudden fast scroll still can, and so can a very busy window. A fast step takes longer for it, measured in a long chat on Linux: about 14% at 1,200px and 38% at 3,000px. Scrolls up to 500px a step cost the same as before (#642, #638).

## 0.0.92

- `@noldova/ui.components.angular`: `nol-permission-card` also folds details whose text is taller than `detailLines` lines because a long line wraps, behind a button that says "Show all". Before, only line breaks counted, so one very long line never folded. The button follows the card's width, and when it goes away while it has the focus, the card takes the focus. Details with more line breaks than `detailLines` keep "Show all N lines" (#637, #634).

## 0.0.91

- `@noldova/ui.components.angular`: inline code in a part of a window with the class `nol-type-scope` is the code size times the message size divided by 13, the kit's default message size, whatever the interface size. Before, a larger interface size alone made it smaller than the words around it. Outside such a part it keeps the code size, and code blocks keep it everywhere. For this `TypographyPainter` also paints `--nol-panel-scale`, the panel size divided by 13 (#633).
- `@noldova/ui.components.angular`: inline code in Markdown source, such as a `markdown` code block, has the string color, its backticks included; before, it had the plain text's (#632).

## 0.0.90

- `@noldova/ui.components.angular`: a part of a window can grow the kit's sizes with Message text size. Inside an element with the class `nol-type-scope` and `--nol-type-scale: var(--nol-message-scale)`, text, spaces, radii, controls and icons are worked out again times the scale. Menus, tooltips and dialogs keep the interface size, and nothing changes outside such a part or at a scale of 1 (#623).
- `@noldova/ui.components.angular`: `Typography.messageScale` gives the message size divided by the panel size, and `TypographyPainter` paints it as `--nol-message-scale` (#623).
- `@noldova/ui.components.angular`: `ThemePainter` paints a theme's looks as `--nol-look-<name>`, and `styles/looks.css`, which `kit.css` imports, gives `--nol-<name>` from them. Components and computed styles keep the old names. An app that reads a painted look from an element's inline style reads it under the new name, and a page that uses `theme.css` needs `kit.css` with it. `paint` also gives its element the class `nol-theme-scope`, so a theme painted on an element other than the root reaches its children (#623).

## 0.0.89

- `@noldova/ui.components.angular`: a virtual list keeps a `reveal` or a row focus it hasn't drawn yet when its owner calls `hold` before the next render. Before, the hold cancelled the reveal, so the view stayed near its old place (#625).

## 0.0.88

- `@noldova/ui.components.angular`: a `nol-virtual-list` of kind Feed shows no "Loading…" text while its rows load. `aria-busy` and the announcement for screen readers stay, and a failed read still shows "These items couldn't load." with Retry. A list of kind Listbox keeps its text (#619).

## 0.0.87

- `@noldova/ui.components.angular`: a row in a configuration table can open on its details: the row under it, marked with the new `tr[nolConfigurationTableDetails]` (`ConfigurationTableDetailsDirective`), and the open row share one band in the `selected` color, with the same ends and no line between them, the pointer on them or not. Under forced colors one outline runs around both. The lines above and below a hovered row's band are now as long as the band (#607).
- `@noldova/ui.components.angular`: in a message's footer, the `nolMessageFooterStart` content stands 0.5rem before the first button's fill, whichever button comes first, and 0.5rem before the time under a bubble with no action or Copy; before, the gap to the button was 0, 1 or 9px, depending on which came first (#607).
- `@noldova/ui.components.angular`: the changed words of a Markdown document with an earlier text are marked by their fill alone, without the underline; forced colors and the document's description still mark them (#607).
- `@noldova/ui.components.angular`: a menu row's or a tab's own tooltip stands. While a menu row has one, the tooltips for its cut texts and for its keys step back, so the row's own should include a title that can be cut; a preview tab says "Preview" through `aria-describedby`, beside the tooltip's text, instead of `aria-description`. A shown tooltip for cut texts only closes once its text fits (#605).
- `@noldova/ui.components.angular`: a TypeScript or JavaScript file whose name ends in `.test` or `.spec` before its extension has an orange `FileBadgeComponent` mark, with the same letters (#608).
- `@noldova/ui.components.angular`: `nol-chip` takes `small`, off by default: 0.125rem lower, with its text in the small role. A button that is all a chip holds shows its focus on the chip's own border, and a button beside other text shows its whole ring; before, the chip cut it (#600).
- `@noldova/ui.components.angular`: a section header's detail shrinks first, and once it has no room left the title ends with an ellipsis instead of running past the header (#600).

## 0.0.86

- `@noldova/ui.components.angular`: a virtual list that follows its end comes to rest at the end when its last row grows in the same frame the list scrolls, such as a chat whose reply ends on a finished step; before, it could stop a few pixels short. A scroll the person made meanwhile stays (#590).

## 0.0.85

0.0.84 was tagged but never published: npm refused its publish as "previously staged". This version holds what 0.0.84 would have, and the address bar's fix.

- `@noldova/ui.components.angular`: `nol-tab` takes `closeShown`, false by default. With it true the close button also shows while the tab is neither selected, hovered nor focused, as a browser's tabs do; a spinner, raised hand, work dot or marker in the slot still takes its place until hover or focus (#578).
- `@noldova/ui.components.angular`: a folder's list in `AddressBarComponent` takes the focus the first time its chevron opens it too, on the Loading row until the rows come, then on the row on the path or the first one, so the arrow keys and Escape work at once; a focus moved elsewhere meanwhile stays there (#583).

## 0.0.83

- `@noldova/ui.components.angular`: in a guttered message, a muted line part keeps the text gap next to a text run, and the block gap next to a code block that starts or ends a run, whatever parts that draw nothing sit between them; the footer keeps the text gap under a line part the same way. The message reads which parts meet once per change of its parts, not per pair (#562).
- `@noldova/ui.components.angular`: a tool call header's fitting counts projected `nolToolCallAction` controls, their gap and the state's margin, so a narrow running call's title keeps its 3rem until the kind's icon folds (#562).
- `@noldova/ui.components.angular`: a read-only `AddressBarComponent` draws its folders muted and its current segment in the strong text color; an editable bar keeps the input's text color (#569).
- `@noldova/ui.components.angular`: a virtual list's scrollable height follows its rows: what a row draws past the rows' end, such as a button hanging below its last line, no longer adds to it, so a feed that follows its latest rests exactly at the browser's end (#572).

## 0.0.82

- `@noldova/ui.components.angular`: a running tool call's header shows its spinner alone; the word "Running" stays hidden in place, so screen readers still read it. An open call's title keeps the width of its closed one-line title, and a parent call's nested count keeps its room, so no header item moves when a call opens (#557).
- `@noldova/ui.components.angular`: `nolMessageSlotAttachedGap` on an attached message slot sets its gap after the part before it, as a CSS length (`--nol-message-attached-gap`, space-1 by default). `nolVirtualRowEnd` on an element of a virtual list row's template marks how the row ends, and the next row reads it as `previousEnd` in its context; a changed mark re-measures the next row (#559).
- `@noldova/ui.components.angular`: a virtual list keeps its scrollable height exact at any length. Past about 1,048,576px the browser stored the space above and below the rows with eighths of a pixel, so its end sat 1px short of the kit's and a drag to the end moved every row on release; the whole pixels and the fraction are now set apart (#565).
- Internal, with no change to the packages: two specs no longer race a process or a fade on slow runners (#560, #563).

## 0.0.81

- `@noldova/ui.components.angular`: `AddressBarComponent` takes `canEdit`, true by default. With it false the bar shows a path the person goes along but doesn't type: no history button or Browse, no field from `edit()`, a click or `error`, and segments folded into More against the field's end; segments, chevrons, their menus and More still report `navigated`. Turning it off while editing ends the edit as cancelled (#551).
- `@noldova/ui.components.angular`: a virtual list whose rows end between two pixels rests a thumb drag that reaches the end, and any place at or past the rows' unrounded end, at the browser's end, so nothing moves on release and a feed that follows its latest stays exactly at its end (#553).
- Internal, with no change to the packages: a spec that sets the page's pixel ratio puts back the ratio it found at the page's current size, so later spec files keep the page's size (#553).

## 0.0.80

- `@noldova/ui.components.angular`: in `MessageLayout.Gutter`, one gap counted from glyphs, `--nol-message-text-gap`, the block gap plus one line of message text less its capital height, stands under the name, between paragraphs and list items, and between a text run and a muted line part, a slot marked with the new `nolMessageSlotLine` (`MessageSlotDirective.isLine`). Such a part sits on the label's line and gives back its half-leading next to text or another line part. Every Markdown run is trimmed to its glyphs, unless it holds an image, and the footer is one label line as tall as its capitals, its icon buttons centred on it, `--nol-message-footer-gap` (the text gap by default) under the last block. Cards and code blocks keep the block gap (#544).
- `@noldova/ui.components.angular`: the message line height is 1.5, down from 1.6, in every layout and in a Markdown view on its own (#544).
- `@noldova/ui.components.angular`: every Material Symbols icon is drawn at `"opsz" 24, "wght" 300, "FILL" 0, "GRAD" 0` from the base styles; the site styles, which every app loads, no longer pin weight 400 (#544).
- `@noldova/ui.components.angular`: `MessageComponent` takes `copyable`, true by default; false hides Copy, as while a reply is being written. A tool call's header takes actions an app projects with `nolToolCallAction`, before its state (#544).
- `@noldova/ui.components.angular`: a pill tab's sides are half of what the pill is taller than an icon, 0.25rem by default, down from the pill padding, so the icon and the close glyph stand 0.25rem from their edges and the close button's hover square as far from the end as from the top and bottom. `--nol-content-padding-inline` follows, so content under a dock's tabs still starts on the icons' edge. A pill tab is 0.25rem narrower (#546).

## 0.0.79

- `@noldova/ui.components.angular`: `ColorChooserComponent`, `nol-color-chooser`, takes an `inherited` input, a new `ColorChooserInherited` with a name, a color and an optional icon, for the color a value follows while it is null, such as a type's color. It is offered first, in None's place, under its own name and tooltip: filled with its color, with its icon on it in place of the check mark. It is checked while the value is null and chooses null, and while it is chosen the contrast warning checks its color. `ColorChooserInherited` refuses a blank name and a color the chooser can't draw. A new `warningRoom` input, true by default, keeps the room for the longest contrast warning below the group; false leaves no room while no warning shows (#540).

## 0.0.78

- `@noldova/ui.components.angular`: in `MessageLayout.Gutter`, a message's footer line sits so that its text and icons are `--nol-message-footer-gap`, a new token that defaults to 1rem, below the last body row, where they sat about 5px under it; an app sets the token to move the footer nearer or farther. A guttered message is about 0.7rem taller; the column layout and a person's bubble are unchanged (#533).

## 0.0.77

- `@noldova/ui.components.angular/markdown`: `MarkdownDocumentComponent`, `nol-markdown-document`, shows a Markdown text in the code block's box, as code by default, with Copy and an eye button in its header that switches to the preview and back; its view grows up to `maxLines` lines of code, 15 by default, then scrolls. `markFrom` marks, on the added background and underlined, the words that differ from an earlier text, in the code as they are and in the preview where the drawn text shows them, passing over Markdown marks, link addresses and reference definitions the preview hides; `variables` marks each `{name}`. Texts whose differing middles pass about 2,000 tokens on each side show no marks. Marks are CSS highlights, so a browser without the CSS Highlight API shows none (#530).
- `@noldova/ui.components.angular/markdown`: `MarkdownEditorComponent`, `nol-markdown-editor`, edits a text in a plain field in the same box, with the preview button, Save and Cancel, and Ctrl+Enter and Escape; a `required` `{variable}` the text lacks disables Save and is named under the field, and `error` shows the owner's message there (#530).
- `@noldova/ui.components.angular/markdown`: `MarkdownCompareComponent`, `nol-markdown-compare`, sets two documents side by side under their titles, as tall as the taller, marks the second's changes from `markFrom`, an earlier text, when given, and stacks them where two 16rem columns don't fit (#530).
- `@noldova/ui.components.angular`: `SelectOption` takes an optional last `tooltip`, which a select's list shows whenever the pointer or the arrow keys rest on the option, at any width; without one, the title shows only while it is cut short, as before. Choice pills ignore it (#524).
- Internal, with no change to the packages: the gallery has a Markdown document section, the docs site a page for each of the three parts, and its symbol subset gains the eye icon (#530).

## 0.0.76

- `@noldova/ui.components.angular`: a tree's spacing is set at three levels, each over the one above: the theme's new `tree-row-gap` token, `--nol-tree-row-gap`, which defaults to the shared row gap, 0.25rem; the tree's `rowHeight` and `rowGap` inputs, which take a CSS length; and a row's own `TreeNode` `rowHeight` and `gapAfter`, with `withSpacing` to copy a row with other spacing. Rows are now spaced by each row's bottom margin, the last row having none, and a drop line sits in the middle of the gap it drops into; with no inputs a tree looks as before (#520).
- `@noldova/ui.components.angular`: in `MessageLayout.Gutter`, a message's actions, footer-start and footer-end move from its top end to a 24px footer line 0.125rem under its text, in faint colors with each icon's own color on hover; the name line is 24px high and 0.5rem above the first block, a message's paragraphs, list items and code blocks are `--nol-message-block-gap`, 0.5rem, apart, and a new sender starts `--nol-message-sender-gap` after the previous footer. With `hanging` on, the avatar hangs in the margin, centered on the name line. A person's bubble in the column layout gets the same footer line (#522).
- `@noldova/ui.components.angular`: a right-click on a link reference card outside its links, such as on its empty space, its age or its excerpt, sends `linkMenu` for the card's `itemHref` as a reference's menu, as a right-click on its title does; a card with no `itemHref` sends nothing (#525).
- Internal, with no change to the packages: the workflows' pins move to the shared workflows' v2.66.0 (#510).

## 0.0.75

- `@noldova/ui.components.angular`: a link reference's `excerpt` option, kept as `LinkReference.excerpt`, shows a few lines of text, such as a file's first lines, on its card between the details and the foot: monospace in a bordered block on `code`, at most four lines, each cut with an ellipsis rather than wrapped, left to right in a right-to-left page; an empty or blank excerpt is refused, and a reference with no card can't have one (#515).
- `@noldova/ui.components.angular`: a link reference's `locationTooltip` option, kept as `LinkReference.locationTooltip`, gives the card's place link a tooltip that also describes it to a screen reader; it needs `locationHref`, a blank one is refused, and a reference with no card can't have one (#515).
- `@noldova/ui.components.angular`: a Markdown view now sends `linkMenu` for a right-click on a reference's chip or a link in its card even when the link is to a file, with the new `LinkMenuEvent.isReference` set; a file link in the text still sends none (#515).
- `@noldova/ui.components.angular`: a link reference card's short age reads "now" for a time less than 45 seconds before or after the clock, where it read "in 0s", and an age for a time that isn't a valid date throws an `ArgumentOutOfRangeException` (#515).
- `@noldova/ui.components.angular`: a finished message learns whether it has drawn any text by walking its rendered nodes up to the first counted character, rather than segmenting its whole text, which cut that work from about 190 ms to under 25 ms in an app's profile of dragging through a long chat (#512).
- Internal, with no change to the packages: when a browser test run stalls, the stall report shows Chromium's threads and native stacks (#508), and bounds its read of Chromium's processes (#513); a link reference's address and card-part checks read two small internal classes instead of tuple arrays (#515).

## 0.0.74

- `@noldova/ui.components.angular`: `TabComponent`'s `workDot` input shows a 0.5rem status dot in the icon's 1rem box in place of a working tab's spinner and its waiting hand: pulsing in `status-ok` while working and still in `warning` while waiting, in the text color under forced colors and still under reduced motion; it stands before the title with `leadingSpinner`, or in the close button's place otherwise, which Close takes on hover and focus; the tab's accessible name and busy mark stay as they are (#505).

## 0.0.73

- `@noldova/ui.components.angular`: `LinkReferenceCardComponent`'s `isInMessage` input, the class `nol-link-reference-card-in-message`, draws the card open under a message: as wide as the message's text column, with `space-3` inside it, `space-2` between its rows, the medium radius, a 1px `card-border` border and no shadow; the chip's card keeps its look (#501).
- `@noldova/ui.components.angular`: a link reference card's place wraps only after a slash or at a space, so each part of it, such as `octocat/` or `hello-world`, stays whole; a part wider than the row is cut with an ellipsis (#501).
- `@noldova/ui.components.angular`: a link reference card's author line keeps the author's whole name and wraps the pills that don't fit beside it onto the next row; only a name wider than the whole card is cut with an ellipsis (#501).

## 0.0.72

- `@noldova/ui.components.angular`: `MessageLayout.Gutter`, a message layout for a conversation that groups each sender's messages: the avatar at its normal size in a gutter before the text, a name line of the author's name, the app's header content and the time, and the actions and footer-end items at the message's top end; a continuation drops the avatar and the name line and shows its time in the gutter on hover or focus; a hovered message fills with `toolbar-hover`, a selected one keeps the selected fill with a 3px accent bar inside its start edge, and under forced colors both take a `Highlight` outline (#494, #496).
- `@noldova/ui.components.angular`: in the gutter, a 12-hour clock's time drops its day period, such as AM, so it fits the gutter; the time's tooltip and accessible name keep the full date and time, and an app's own `clock` format from `provideTimeFormats` shows as the app gives it. (#496).
- `@noldova/ui.components.angular`: `LinkReferenceCardComponent`, `nol-link-reference-card`, is exported, so an app can draw a link reference card open on its own, at 27.5rem and never wider than its container less `--nol-space-4` (#495).
- `@noldova/ui.components.angular`: the link reference card's age and place are the model classes `LinkReferenceAge` and `LinkReferencePlace`; the card shows the same text (#497).

## 0.0.71

- `@noldova/ui.components.angular`: an avatar measures its initials only in its resize observer's callback, once the browser has laid them out, when they first show and after each change, so a page that renders many avatars at once forces no layout for them. The fitted size is unchanged (#485).
- `@noldova/ui.components.angular`: `--nol-text-terminal` is 0.75rem in place of 0.8125rem, so `nol-terminal-output` draws at 12px at the default panel size, the terminal's own new default (#489).
- **Visible change**: a chat's terminal output is one pixel smaller at the default panel size, 12px where it was 13px, and its rows are shorter to match.
- `@noldova/ui.components.angular`: `nol-diff-view` shows a `DiffUnnumberedHunk`, made of `DiffUnnumberedLine`s that have only a kind and a text: its header shows its section without a range, its number columns stay empty, and it has no comment target and no Show lines above or below. `DiffHunk.isNumbered` is false only for such a hunk (#482).
- `@noldova/ui.components.angular`: the site lockup, header and footer take `iconRatio`, the icon file's width over its height, 1 by default, and keep that box before the icon loads, so a wide icon no longer moves the wordmark and the header's links when it arrives (#471).
- `@noldova/ui.components.angular`: a canvas's Fit keeps clear only the map as it is drawn, an inset above its top, rather than its full 7rem band, so content that draws the map short gets the room the map doesn't take (#469).
- `@noldova/ui.components.angular`: a virtual list that follows a feed goes back to its end after the browser clamps its scroll to content that then grows back before the list sees the change, where it could stop short of its end while still following (#474).
- `@noldova/ui.components.angular`: the kit's Angular peers and `@angular/cdk` are 22.3.3, Angular's newest, and its build tools 22.3.1 (#483).
- Internal, with no change to the packages: the workflows' pins on `.github` move to v2.63.4, v2.63.5 and then v2.64.0 (#473, #478, #487); `actions/setup-node` moves to 7.2.0 (#435).

## 0.0.70

- `@noldova/ui.components.angular`: `VirtualListComponent.isSettled`, a signal that is true from the frame in which the list has measured every row it renders, none of them moved a row, it has drawn each row's item or its failed read and no row's image is still decoding, and false from any change until then, so a host, or its tests, waits on it rather than on animation frames (#465).

## 0.0.69

- `@noldova/ui.components.angular`: a menu row takes an optional `detail`, a muted monospace line in the small text size, such as a full path (#461).
- **Visible change**: on a menu row with a description, the value, key, check mark and chevron now sit on the label's line, where they were centred across the row before. Rows without a description are unchanged.

## 0.0.68

- `@noldova/ui.components.angular`: a column message's header, `MessageLayout.Column`, is at least the chip's height, `--nol-chip`, with or without a chip in its header content, so a status chip that comes or goes no longer moves the message or anything under it; without an avatar, the header was 18px bare and 20px with a chip. A person's bubble has no header and is unchanged (#457).

## 0.0.67

- `@noldova/ui.components.angular/testing/node`, a new entry: a Node.js tool for a `vitest.config.mts`, which loads in no browser. `ShortScreenshotNames.screenshot`, put in place of Vitest's own `__vitest_screenshot` command, saves a failed test's screenshot whose file name is longer than its short form under that short form: the name's first 100 bytes, never cut inside a character, a hyphen, 16 hexadecimal digits of the whole name's SHA-256 and the extension. It prints `Screenshot of "<long file name>": <path>` in the run's output, so a name past the 255 bytes macOS, Linux and Windows allow no longer loses the screenshot to `ENAMETOOLONG`, and a name that fits stays as it is. `ShortScreenshotNames.shorten` gives the short name, and the entry exports the command's interfaces (#453).

## 0.0.66

- `@noldova/ui.components.angular`: `IconButtonComponent` takes `compact`, false by default. With `tabAction`, the button's hit region and hover fill are 1.25rem each way in every theme, for a strip of 1.25rem rows such as a diff view's actions beside its changed lines. It is under 24px by WCAG 2.5.8's spacing exception, so its owner keeps the centres of any two compact buttons at least 24px apart, such as a 0.25rem gap in a row, and no other target inside a 24px circle on its centre; the icon button's document says so. Without `tabAction`, or with `filled` or `overlay`, it does nothing (#446).
- `@noldova/ui.components.angular`: Dark `--nol-code-comment` is #6C9B57 in place of #6A9955, so a comment keeps 4.5:1 over a removed diff line's tint, 4.56:1 where it was 4.47:1, and reaches 5.47:1 on the code surface. Light is unchanged (#448).

## 0.0.65

- `@noldova/ui.components.angular`: `MessageComponent`, `nol-message`, takes `copySource`, null by default, a function that returns a message's whole text later, for a message that holds only part of it. Copy waits for it, named "Copying message…" with the progress glyph, marked busy and announced once, and ignores clicks meanwhile. It then copies what the function returns, drops a text that comes after the message is removed, and copies nothing and says it couldn't copy when the function returns null or rejects (#442).

## 0.0.64

- `@noldova/ui.components.angular`: a changed diff line's `--nol-added-background` and `--nol-removed-background` are now `--nol-status-ok` and `--nol-status-failed` at 15% over the surface, in place of the added and removed colors at 10%. New `--nol-added-current` and `--nol-removed-current` tint the current change's lines a step stronger, at 22%. New `--nol-added-number` colors an added line's number: `--nol-status-ok` mixed 80% with black in light mode and 67% with white in dark mode, so it keeps 4.5:1 over both tints on the code surface and the code header. Plain code text keeps 4.5:1 over every tint (#438).

## 0.0.63

- `@noldova/ui.components.angular`: `ToolCall` takes `isOutputNumbered`, false by default, for output whose lines start with their numbers as a file read prints them: spaces, the number, then a tab, `→`, `:` or `|`. With it and an `outputLanguage`, `nol-tool-call` keeps each line's number prefix plain and colors the rest of the line in the language as if the prefix weren't there. The shown text, a selection and Copy output keep the same characters. Without a language the option changes nothing (#430).

## 0.0.62

- `@noldova/ui.components.angular`: `MessageComponent`, `nol-message`, takes `continuation` in the column layout too. A column message that continues the one above has no header and no avatar, as `header` false draws it. It starts its blocks 0.75rem below its top, the `space-3` token, where a column message starts 1.5rem down. The `nol-message-continuation` class marks a continuation in either layout. A row continuation is unchanged (#425).
- `@noldova/ui.components.angular`: `ToolCallComponent`, `nol-tool-call`, takes `compact`, for lists of calls in a narrow panel. A compact call shows its state's glyph, or the spinner while running, in the kind's icon's place, names the state and the call's error in its tooltip, and shows its time taken short, such as "19s" or "2m 05s", in place of the status text. Nested cards take it too (#421).
- `@noldova/ui.components.angular`: `ToolCall` takes `outputLanguage`. With one, `nol-tool-call` colors the output as `nol-code-block` colors code. Without one, output that carries ANSI escapes shows in their colors and styles on the terminal's colors, without the escapes, and Copy output copies it without them. A code input shows as its code alone, in the output's box. `TerminalOutputReader` is exported: it reads text with ANSI escapes into `TerminalOutputLine`s, a chunk at a time (#423).
- `@noldova/ui.components.angular`: `CanvasComponent`, `nol-canvas`, fits again when a resize pushes content that its fit showed whole out of the free area, as long as the view is still its own fit. A view the person moved is kept, and content that arrives after the first measure gets its first fit (#420).
- `@noldova/ui.components.angular`: its `@noldova/context.core` and `@noldova/context.exceptions` peers move from `>=0.0.19 <0.1.0` to `>=0.0.20 <0.1.0`; an app that names them moves them to 0.0.20 with the kit (#416).

## 0.0.60

- `@noldova/ui.components.angular`: `MessageComponent`, `nol-message`, takes `actionsShown`, false by default. With it on, the message's actions, footer and tools stay shown while it isn't hovered or focused, each action's icon in the muted text color at rest and in the text color while the action is hovered or has the keyboard focus, so a list of compact messages can keep a copy button in one place (#412).

## 0.0.59

- `@noldova/ui.components.angular`: its `@noldova/context.core` and `@noldova/context.exceptions` peers move from `>=0.0.18 <0.1.0` to `>=0.0.19 <0.1.0`; an app that names them moves them to 0.0.19 with the kit (#404).
- `@noldova/ui.components.angular`: `SiteLockupComponent`, `SiteHeaderComponent` and `SiteFooterComponent` take `wordmarkDark`, a site's wordmark file for dark mode, null by default. With it, the lockup draws `wordmark` and `wordmarkDark` as images in their own colours, each only in its mode, as `icon` and `iconDark` show, in the box `wordmarkRatio` gives; without it the wordmark stays a mask in the title colour (#401).
- `@noldova/ui.components.angular`: the lockup's `icon` and `iconDark` are drawn at the wordmark's height and as wide as their files' proportions make them, a square until a file loads; before, a wide glyph was letterboxed into a square. The lockup emits `iconRatioChange` with the shown icon's width over its height, and the site header fits its links again when that changes (#401).
- `@noldova/ui.components.angular`: a tooltip adds its document `keydown` listener for Escape only while it is scheduled or shown, and removes it once it hides, its show is dropped or its host is destroyed; before, every tooltip host kept one from the start. Escape behaves as before (#405).

## 0.0.58

- `@noldova/ui.components.angular`: `SliderComponent` takes `describedBy`, the id or space-separated ids of the elements that describe its thumb, such as a setting's description and its field message, as the kit's other controls do; the thumb's `aria-describedby` carries them, and null, the default, leaves it off (#395).
- `@noldova/ui.components.angular`: the canvas map gives way wherever it would leave Fit no room. In either placement it hides when the free area beside it is empty or too short to hold the content at Fit's smallest zoom, 25%, as a floating map already did when its top would pass the canvas's top; its button stays pressed, Fit treats it as absent, and it shows again once the canvas has room (#387).

## 0.0.57

- `@noldova/ui.components.angular`: `SliderComponent`, `nol-slider`, picks a number from `min` to `max`, 0 to 100 unless set, in steps of `step`, with its value shown beside the track, written by `format` or in the app's locale. The thumb has the slider role, named by `label`; the arrow keys move it by a step, Arrow Left and Arrow Right following the writing direction, Page Up and Page Down by ten, Home and End to the ends, and a press on the track moves it there and a drag follows the pointer. `value` binds two-way and the slider works as a signal forms control, whose `min`, `max` and `disabled` rules it takes; `touch` reports the focus leaving it. Under the pointer the thumb's ring turns the strong text color and while pressed the accent, each at least 3:1 against its rest look. The gallery's `GalleryState` gains `Pressed`, with the `nolGalleryPressed` mark, for a cell that shows a pressed look (#384).

## 0.0.56

- `@noldova/ui.components.angular`: an app can choose the corner radius of the kit's dropdowns and menus with a `DropdownRadius`: `Small`, `Medium` or `Large`, the default and the look so far. `MenuComponent` and `CompletionListComponent` take it as `radius`, the mention field as `nolMentionFieldRadius`, and `AddressBarComponent` as `dropdownRadius`, for the list it opens under the field and its "No recent folders" box; a segment's folder menu keeps the menu's own radius. A row's fill takes the radius a step below its frame's, and a mention list's two steps below, never under `--nol-radius-hover`. More looks can come later without breaking anyone (#372).
- `@noldova/ui.components.angular`: in a completion list whose choices have descriptions, a choice's note, such as its kind, sits on its label's first line, sharing its baseline, and its icon centres on that line; before, both centred on the label and description lines together. Such a list also leaves `--nol-menu-trail-gap`, 2rem, before its notes, so the longest description stays clear of them. A list without descriptions is unchanged (#373).
- `@noldova/ui.components.angular`: the address bar's edit ends, cancelled, whenever the focus leaves the field, from the typed path or from the history or Browse button inside it, by Tab, Shift+Tab or a click, and `editingEnded` reports it once. Before, only leaving the typed path ended it, so tabbing on past the buttons left the field editing, with its border and fill. Moving between the typed path and those buttons keeps the edit, and a click on Browse ends any edit before it reports `browsed` (#380).

## 0.0.55

- `@noldova/ui.components.angular`: `AddressBarComponent` takes a `border` input, an `AddressBarBorder`: `Default`, the default and the look so far, or `None`, for a bar in a panel's header that frames it already. With `None`, while the bar shows its segments the field's border is transparent at the same width and it has no fill, so nothing moves; a segment under the pointer still takes the toolbar hover fill and one the keyboard focused its accent outline, and while editing the field takes its box back. Under forced colors every border is the default one. More looks can come later without breaking anyone (#360).
- `@noldova/ui.components.angular`: a list's selected row takes a new, dimmer color token, `selected-inactive`, while the focus is outside the list, hovered or not, and the selected fill again once a row has the focus, so two lists side by side show which one has it. The token falls back to `selected`: #ECECEC in light and #323232 in dark, with text at 4.5:1 on it. Under forced colors the selected row stays `Highlight` (#361).
- `@noldova/ui.components.angular`: with `canBrowse`, the address bar's Browse for a folder button sits inside the field, at its end, right after the history button and as large, and comes next after it in the keyboard order; before, it followed the field, 0.25rem after it. The bar keeps `--nol-address-bar-gap` before the history button while segments fold, and folds them once the field is too narrow for both buttons (#369).
- `@noldova/ui.components.angular`: its `@angular/cdk` dependency moves from 22.3.0 to 22.3.2, Angular's newest; an app that names `@angular/cdk` itself moves it with the kit.

## 0.0.54

- `@noldova/ui.components.angular`: a virtual list whose end falls between two pixels, as rows a part of a pixel tall make it, now takes the browser's full end: the rows' height less the view's, each rounded to the nearer whole pixel. A following feed rests there and stays there as rows load, and keys, reveals and parts stop there, so the last row's bottom is less than a pixel from the view's bottom rather than cut by up to a pixel. Before, the list rested at the end rounded down (#357).
- `@noldova/ui.components.angular`: a `CompletionChoice` can carry a `description`, its seventh argument. The completion list shows it as a small muted line under the label, cut to one line with an ellipsis, and an option is described by it for screen readers. A cut label or description shows its full text in a tooltip under the pointer; each time the owner moves the active choice to a cut row, a tooltip beside the list shows the label and the description. The first Escape hides that tooltip and reaches the owner's field already marked handled (`defaultPrevented`), so an app whose own field owns a completion list should leave such an Escape alone and close the list only on the next one, as the address bar now does; an owner that closes its list on any Escape would hide the tooltip and close the list on the same key (#353).

## 0.0.53

- `@noldova/ui.components.angular`: a long smooth scroll toward a virtual list's start keeps moving to where it was going when rows near the start, not yet measured, grow as it brings them in. While the scroll runs, the rows begin above the view's top, out of sight; when it ends, the list's scroll position takes their place, so nothing shown moves and the rows before the view are there at once. A row the person focused keeps its place through it. Before, the rows' growth stopped such a scroll short (#341).
- `@noldova/ui.components.angular`: a feed whose host lets the list's view grow with its rows, and whose source answers a read a frame late, as a reply history's store does, takes rows added at its end, and their growth a frame later, with no "ResizeObserver loop completed with undelivered notifications" error, and keeps its end. The error came with 0.0.48's render inside the list's measure (#351).
- Internal, with no change to the packages: the build's `npm ci` fails an install that passed without an optional package the machine needs, and runs it again when that package's download broke (#348).

## 0.0.52

- `@noldova/ui.components.angular`: its Angular peers, `@angular/common`, `@angular/core`, `@angular/forms` and `@angular/platform-browser`, move from 22.3.0 to 22.3.2, Angular's newest. Since the kit names them exactly, an app moves its own Angular packages to 22.3.2 with it. Angular's build tools, `@angular/build` and `@angular/cli`, and `@angular/cdk` stay at 22.3.0, their newest (#350).
- `@noldova/ui.components.angular`: `AddressBarComponent` reports `editingEnded` when an edit of its path ends: true when the person cancels it, false when they enter a path. It takes `keepsFocus`, true by default. With `keepsFocus` true the bar puts the focus back on its current segment when an edit ends, as before. With false, it leaves the focus to the app, which moves it where it wants on `editingEnded`, such as its own list (#336).
- `@noldova/ui.components.angular`: `AddressBarLeadDirective` (`[nolAddressBarLead]`) puts an element at the address bar's start, before the segments, such as an icon button for a menu of drives and places. An empty slot takes no room. The bar counts the slot's width when it folds the segments, and folds again when the slot's content appears or changes width, so the last segment still ends before the history button. Moving the focus from the typed path to the slot's content ends the edit as cancelled. The docs site's address bar example and the gallery's "With a places menu" cell show it (#336).
- `@noldova/ui.components.angular`: a smooth scroll toward a feed's start moves its full distance while the rows near the start measure taller than their estimate. The rows within the margin of the start are now rendered and measured while the list rests. Before, they grew as the scroll brought them in, and a 100px wheel moved the view 20px (#338).
- Internal, with no change to the packages: the test runs log Vite's dependency optimizer beside the browser sessions' stages, so a run whose sessions don't connect shows any rescan or reload (#143).

## 0.0.51

- `@noldova/ui.components.angular`: `VirtualListComponent` takes `isInset`, false by default. An options list bound with it draws each option `--nol-tab-inset` inside both of its sides, so its hover and selected fills sit inside the list as a tab's pill sits in its strip, while the option's content stays `--nol-space-2` from the list's start. A feed ignores it, and a list that doesn't bind it draws as before. The gallery's Virtual list specimen shows an inset options list (#287).
- `@noldova/ui.components.angular`: a virtual list's `reveal()` or `focusRow()` called in the same task that gives it a new source applies to that source once the list takes it, unless a later reveal or row focus, or the reader's scroll, comes first. Before, the call acted on the old rows and the new source then showed from its top (#307).
- `@noldova/ui.components.angular`: the default theme's terminal colours are new, in both modes and in the dark terminal set. Every ANSI foreground reaches 4.5:1 on the terminal background as stored, except white in light mode, black in dark mode and the dark terminal set's black in both modes, the slots nearest the background. The terminal's `minimumContrastRatio` of 4.5 still lifts colour-on-colour text when drawn (#284).
- `@noldova/ui.components.angular`: a smooth scroll in a feed, as a wheel or a key starts one, moves its full distance over rows that measure shorter than their estimate. Before, near a feed's end the rows shrank as they came into the range, before their measure re-padded them, and the browser stopped the scroll after a few pixels (#327).
- Internal, with no change to the packages: the virtual list's feed specs render under the theme and take their numbers from the rows' slots (#298); a spec reaches the virtual list's scroll while the list holds a saved place on every target, which the coverage gate needs (#334); the workflows' pins on .github move to v2.61.0 (#309).

## 0.0.50

- `@noldova/ui.components.angular`: in `nol-diff-view`, while a file's header has the focus, Down and Up without Shift, Ctrl, Alt or Meta move it to the next or previous file's header, and Home and End to the first or last; none of them wraps or leaves the list. `DiffViewComponent.focusFirstFile()` focuses the first file's header and returns true, or returns false when the view shows no file, so an app can focus something else (#321).
- `@noldova/ui.components.angular`: `AddressBarComponent` (`nol-address-bar`), with `AddressSegment`, is the location bar a file manager shows above a folder: a toolbar of the path's segments with a chevron between each two, whose menu lists the segment's children from `childrenOf(path)`; leading segments that don't fit fold into More; `edit()`, a click after the last segment or the history button turns it into a combobox holding the path, with the app's `suggestions` and the recent locations from `history`, which Delete or Remove takes out; and an optional Browse button. It reports `navigated`, `historyRemoved`, `browsed` and `queryChange`, and `error` shows a message under the path being edited. The kit adds no window-wide keys: an app binds Ctrl+L, Alt+D or Cmd+L to `edit()` itself. Two metric tokens come with it, `--nol-address-bar-segment-width` and `--nol-address-bar-gap` (#297).
- `@noldova/ui.components.angular`: a `CompletionChoice` takes an optional icon, group, removable flag and `CompletionMatch`, the part of its label shown in the emphasis weight. The completion list draws a group under its label, after a separator when rows come before it, and a removable choice with a Remove button that reports `removed` rather than `chosen`, named by the new `removeLabel` input; `isActiveFilled` gives the active row the list's active fill and text. Lists that use none of these draw and behave as before (#297).
- The docs site has an Address bar page with a working example, and the gallery an Address bar specimen (#297).

## 0.0.49

- `@noldova/ui.components.angular`: in `nol-dialog`, while an action or a control in one, such as a split button's part, has the focus, Left and Right without Shift, Ctrl, Alt or Meta move the focus to the next action the arrow points to that can take it, in the row's order, wrapping at its ends; right to left, each arrow still moves the way it points. Hidden and disabled actions and links without an address are passed over. A field, list or other control that has the focus keeps its arrows, and Tab, Shift+Tab, Enter and Escape work as before (#311).
- `@noldova/ui.components.angular`: a virtual list taken out of the document and put back, as an app does when it moves a page, comes back at its place from the first frame it paints. Before, a list put back within the same task came back scrolled to the top with its old rows below, and one kept out for a frame or more came back a frame late (#293).
- `@noldova/ui.components.angular`: a virtual list's row revealed by Nearest is fully in view once the rows measure, also when they measure taller than their estimate. Before, a row near the view's end could stay partly below it (#302).

## 0.0.48

- `@noldova/ui.components.angular`: `TabMarker` takes an optional `TabMarkerTone` (Accent by default, Neutral, Warning or Danger, from `--nol-accent`, `--nol-icon-color`, `--nol-warning` and `--nol-error`) and an optional `TabMarkerPlacement` (Start by default, or Close), as `new TabMarker(glyph, label, tone?, placement?)`. Its glyph may be null, which draws a filled dot 0.5rem across, from the new size token `--nol-tab-dot`. A Close marker stands where the close glyph is: on hover or keyboard focus the close button takes its place and closes as before, the tab keeps its width, and the close button's name and tooltip say the marker's text first, such as "Unsaved changes. Close notes.md" (#299).
- `@noldova/ui.components.angular`: `VirtualListComponent.focusRow(index)` scrolls the list the least that shows the row at that position, renders it if needed and focuses it, as the arrow keys do; a position out of range focuses the first or last row, and an empty list does nothing. A feed's row now takes a pending focus once its item binds, where before the focus was dropped (#280).
- `@noldova/ui.components.angular`: a virtual list's first painted frame shows its rows measured and at the right scroll. When a measure changes which rows its range holds, the list renders and measures the new range before the frame paints, up to 16 times, with a console warning past that; before, the frame showed the old rows at the new offsets (#275).
- `@noldova/ui.components.angular`: a binary file's row in `nol-diff-view` no longer shows "+0 −0". It shows the app's note where the counts were, or nothing there. `DiffBinary` takes the app's message, a note for its row and a detail line under the message, as `new DiffBinary(message?, note?, detail?)`; `new DiffBinary()` shows what it showed before. `DiffFile` takes an optional `pathTooltip`, its 9th parameter, which shows over its row's path and is read by screen readers (#282).
- `@noldova/ui.components.angular`: `nolTooltip` takes `nolTooltipAnchor`, a selector for the part of the host the tooltip opens over, such as a header's path text. The host still opens the tooltip and is the element it describes. When the selector finds nothing, the tooltip opens over the host (#282).
- `@noldova/ui.components.angular`: three site parts join the site entry and the main entry, each with an entry of its own. `@noldova/ui.components.angular/site/strip` gives `SiteStripComponent` (`nol-site-strip`), a centred row of names under a title, and `SiteStripItemComponent` (`nol-site-strip-item`), whose mark is a mask, a `SiteMark` or projected content. `@noldova/ui.components.angular/site/repository` gives `SiteRepositoryComponent` (`nol-site-repository`), copy and a text link beside a tilted card of a repository with its `SiteFact`s. `@noldova/ui.components.angular/site/questions` gives `SiteQuestionsComponent` (`nol-site-questions`) and `SiteQuestionComponent` (`nol-site-question`), native disclosures of which only one is open at a time in every supported browser (#151).
- `@noldova/ui.components.angular`: a new entry, `@noldova/ui.components.angular/site/code-block`, gives `SiteCodeBlockComponent` (`nol-site-code-block`), with `ShellRun`, `ShellRunState` and `ClipboardWriter`. Its toolbar's tooltips load their engine only once the block renders, so a website's start that shows a code block holds neither the tooltip engine nor the Angular CDK's dialog, overlay and portal. `CodeBlockComponent` from the main and code-block entries keeps its tooltip in the start, as before (#245).
- `@noldova/ui.components.angular`: the site entry exports `TextFieldComponent`, `TextFieldBoxComponent` and `TextFieldEndDirective`, the same classes as the main entry's, so a site needs no main entry for a search field (#138). `input[nol-text-field]` and `textarea[nol-text-field]` take `large`, false by default: at least `--nol-site-field-height` (3rem) high, `--nol-site-field-padding` (1rem) at each side, the site radius (0.75rem) and the site text. Inside `nol-text-field-box`, the box takes the large height and padding too (#223).
- `@noldova/ui.components.angular`: the typography entry no longer reads the kit's shared strings. An app whose start imports only entries such as button and typography no longer holds `resources.js`, about 15 kB. A lazy page's parts no longer add the kit's strings to a start that doesn't use them (#16).
- `@noldova/ui.components.angular`: the anchored overlay, the popover trigger, the site header's menu and the virtual list no longer call `checkVisibility()`, which Safari has only since 17.4. They now work in Safari 16.5 to 17.3, where those calls threw before (#233).
- `@noldova/ui.components.angular`: a code block is as tall when its line scrolls as when the line fits. Its bottom padding now gives up only the room its sideways scrollbar takes, measured as `--nol-code-scrollbar-height`. An overlay scrollbar, as on a phone, takes no room, so the padding stays 0.875rem (#18).
- `@noldova/ui.components.angular`: a code pattern that fails to compile is no longer cached. Later highlighters on the page compile it again instead of skipping it, so their code no longer reads as plain (#28).
- `@noldova/ui.components.angular`: in the default `nol-site-card-grid`, a last card that would sit alone on its row spans the row: in two columns from 37.25rem when the count is odd, and in three from 56.5rem when the count is 3n+1. The span needs no script, so a prerendered page draws it too. The grid is now an inline-size container named `nol-site-card-grid`, so it needs a definite width. Grids with `columns` set keep their layout (#234).
- `@noldova/ui.components.angular`: a site card's text is at most `36em` wide, about 75 characters a line. A card that spans its row keeps no 4.625rem least height. Content projected under a card's text, such as an action, ends at the card's bottom edge, level across the row (#239).
- `@noldova/ui.components.angular`: the site footer's fine print is at most about 75 characters a line (21.75rem at its 0.6rem size) at every width, and still wraps under the rest as its own row (#236).
- `@noldova/ui.components.angular`: at 47.5rem and narrower, the site footer's © notice comes after the link groups, in the order it is drawn and reached by Tab. Wider footers keep it under the line in the brand column. The footer now holds two `.nol-site-footer-notice` elements, one hidden at each width, so a site's test that expects one such element should pick the shown one (#238).
- `@noldova/ui.components.angular`: `SiteHeroComponent`'s heading has a space between its title and its accent, and its side text has a space before its closing words. Search, reader and copy views no longer run the words together. The layout doesn't change (#160).
- `@noldova/ui.components.angular`: the kit's `glyphs.json` gains `models` beside `parts`, listing the glyphs the kit's models hold, such as `LinkReferenceAction`'s `open_in_new`. The symbols tool adds a model's list wherever a site imports that model, so a site that uses the default no longer has to name the glyph itself. The tool also reads a `glyphs.json` from before models (#244).
- `@noldova/ui.components.angular`: the symbols tool's `MaterialSymbolsSite` takes `moreCode`, other folders of code a site's pages show, and `wholeFontParts`, parts shown only on pages that load the whole font, whose lists the subset leaves out. The tool also keeps a glyph held in a field whose name starts with `glyph`, such as `glyphShield` (#231).
- The docs site serves only the Material Symbols glyphs it draws, about 9.2 KB in place of the whole 5.4 MB font, on every page except the icon chooser's (#231).
- The docs site gives every site part a page in its Site group: Site header, footer, hero, section, card, card grid, closing, code block, question and strip item, plus pages for the strip, repository and questions (#261, #151).
- The docs site's keyboard gaps are closed. Tab out of the search, or Escape from a result, closes the results. Tab past the phone menu's last link closes the menu. Following an outline link moves the focus to its heading (#26).

## 0.0.47

- `@noldova/ui.components.angular`: the site header draws its menu wherever its lockup, links and actions don't fit on one row with at least the links' own gap between them, which it measures at any width and for any number of links, as well as below 47.5rem; drawn so above 47.5rem, it keeps its own height and insets. Until it has measured, as on a prerendered page, its row hides a link that doesn't fit rather than draw it over the lockup or under the actions. The menu is drawn by a class the header sets, not a container style query, so every supported browser draws it, Safari from 16.5 and Firefox from 117 included (#228).

## 0.0.46

- `@noldova/ui.components.angular`: `SectionHeaderComponent` takes `actionsShown`, false by default, which shows its actions at rest in the place and spacing they take while hovered, for an action people should find without hovering, such as a side panel's add button; and `caretPosition`, a new `SectionHeaderCaretPosition`, `End` by default, whose `Start` draws a collapsible header's caret before the label, 0.5rem from the header's start edge. The new `SectionHeaderDetailDirective`, `nolSectionHeaderDetail`, marks text that always shows after the heading and before any actions, such as a count, in `--nol-text-small` and `text-muted`, ending with an ellipsis where the room runs out; the heading role then moves to an element holding the icon, the label and the caret (#186).
- `@noldova/ui.components.angular`: the `code-block` entry exports `ClipboardWriter`, the same class as the main entry's, so an app that shows the code block provides its Copy's writer without importing the main entry; a check builds an app from that entry alone and fails if it ships KaTeX (#224, #17).
- The docs site's icon has the rounded corners of Commitline's, a 60.75 radius on its 270-unit square, in its SVG and its PNGs (#226).

## 0.0.45

- `@noldova/ui.components.angular`: on a screen 47.5rem and wider, a site section's copy takes the right half of its row, starting at the middle of the content, and its title the left half less the 1.875rem gap, in place of the copy filling what the title leaves; below 47.5rem the copy stays under the title (#222).

## 0.0.44

- `@noldova/ui.components.angular`: `SectionHeaderComponent` takes `quiet`, false by default, which draws the label in `text-faint` at `--nol-text-message`, 0.8125rem, for group labels on `window` that read quieter than the rows under them, such as a docs menu's; a hovered collapsible quiet header's label is `text-muted`, uppercase keeps its capitals at `--nol-text-small` and only takes the color, the header's height and insets don't change, and under forced colors the label takes the system's text color (#218).

## 0.0.43

- `@noldova/ui.components.angular`: `SiteStageService` and `SiteStage`, with the `SiteLink` its `link` takes, have an entry of their own, `@noldova/ui.components.angular/site/stage`, so a website whose start imports only the header, footer and stage entries keeps the site hero, sections, cards and closing out of its start; the site entry and the main entry still export them (#216).

## 0.0.42

- `@noldova/ui.components.angular`: a hovered icon-only footer link, such as X, underlines its mark with a line as wide as the mark and as thick as a border, in `text-strong`, in place of the `toolbar-hover` face, as the footer's other links are underlined (#214).
- `@noldova/ui.components.angular`: the site footer's fine print is drawn at 0.6rem (`--nol-site-footer-fine-print`, a new token) on a line 1.5 times its size, in `text-faint`, a new text color, #727272 in light and #818181 in dark, the dimmest gray that keeps 4.5:1 on `window`, in place of the kit's small text in `text-muted` (#213).

## 0.0.41

- `@noldova/ui.components.angular`: a `SiteLink` takes `isIconOnly`, false by default. A footer link with an icon and `isIconOnly` draws its icon alone, in a pointer target from the group's edge, named and tooltipped by its label, such as X beside its mark, and shows `toolbar-hover` on a face centred on the mark when hovered (#210).
- `@noldova/ui.components.angular`: `SiteFooterComponent` takes `finePrint`, plain text such as a trademark notice, drawn as the footer's last row in the kit's smallest text and `text-muted`; null, the default, for none (#212).
- `@noldova/ui.components.angular`: a link reference card's age tooltip writes the full time in the app's full time format when it gives one with `provideTimeFormats`, and in the kit's own otherwise (#203).

## 0.0.40

- `@noldova/ui.components.angular`: the site header takes `translucent`, true by default. False keeps the header in the window's color while the page scrolls under it, in place of 92% of it over a blur, for a documentation site whose readers read long text under it; the docs site turns it off (#208).

## 0.0.39

- `@noldova/ui.components.angular`: in the site header's bar, the theme switch's track, each social link's hover and focus face, and the phone's search and menu buttons stand as high as the Download button, 2rem (`--nol-site-menu-button`, in place of 2.375rem), each with Download's small radius, in place of 1.875rem, 1.5rem and the medium radius; the switch's pills take the hover radius to fit inside its corner. GitHub and X stand 0.25rem apart as one group, their marks 1rem (`--nol-site-social-mark`, a new token) in place of 1.125rem, and the groups stay 1.25rem apart. On a phone each bar button's taps reach a menu row tall and out to halfway to the next button, so a tap never lands on its neighbor (#206).
- `@noldova/ui.components.angular`: a hovered header link is drawn in `text-strong` with no underline, and the version's text stands on the lockup's bottom line without moving the lockup (#206).
- `@noldova/ui.components.angular`: `styles/site.css` draws every Material Symbols icon at `"opsz" 24, "wght" 400, "FILL" 0, "GRAD" 0`, so a site's icons look alike whatever their size (#206).
- `@noldova/ui.components.angular`: the site footer takes the product's `icon` and `iconDark`, drawn before the wordmark as in the header's lockup, so a site's footer lockup matches its header (#206).

## 0.0.38

- `@noldova/ui.components.angular`: a site section takes a `shot`, a `SiteShot` drawn as the hero draws its own: a framed image for each theme, with its 2× file in `srcset`, the shell's width in `sizes`, its width, height and alt text, loaded lazily. It stands at the shell's full width, 2.625rem under the section's content, 1.8125rem below 47.5em, or in the content's place when there is none; null, the default, draws none. The section's entry, `/site/section`, exports `SiteShot` too (#199).

## 0.0.37

- `@noldova/ui.components.angular`: the site package tells the page's stage from its host and gives addresses and links at that stage. `SiteStage` is `Production`, `Sandbox` or `Staging`. `SiteStageService.stage` is `Sandbox` or `Staging` when that label stands just before `noldova.com` or `noldova.dev` in the host, and `Production` otherwise, the prerender included. `address(href)` adds the stage's label to an absolute address on those domains that names none, and `link(link)` gives a `SiteLink` at that address. The site footer's Noldova link and the docs site's Privacy link follow the stage (#193).
- `@noldova/ui.components.angular`: the site footer's default notice draws Noldova's wordmark in place of the word, `© <year>` and the logo, linking to https://noldova.com at the page's stage and named Noldova. The logo is inline, in the notice's color in every theme, as high as its capitals, and `LinkText` under forced colors; the kit ships no file for a site to serve (#194).
- `@noldova/ui.components.angular`: on a phone, the site header moves the theme switch into the menu only when the lockup's whole name and version don't fit beside it, as it measures, in place of #178's fixed 30rem and 37.5rem widths. The `nol-site-header-with-download` host class is gone (#182).
- `@noldova/ui.components.angular`: in the site header's bar, the theme switch stands as high as the Download button's face, 1.875rem, in place of 2.375rem; the open phone menu keeps its menu-row pills (#191).
- `@noldova/ui.components.angular`: the site lockup's icon is a square as high as the wordmark, in place of 1.75rem, so an icon and a wordmark drawn to their files' edges stand on the same lines (#192).
- `@noldova/ui.components.angular`: the package ships `glyphs.json`, exported as `./glyphs.json`: the Material Symbols glyphs each exported part can draw, `{ "parts": { "<ClassName>": [sorted glyphs] } }`. A site subsets the icon font to the union of the parts it uses, plus its own icons. A new check fails when a glyph of the kit's source is in no exported part's list (#185).

## 0.0.36

- `@noldova/ui.components.angular`: each part of a site has its own entry, `@noldova/ui.components.angular/site/header`, `/site/footer`, `/site/hero`, `/site/section`, `/site/card` and `/site/closing`, each exporting the part's classes and the models it takes, the same ones `/site` exports, which keeps exporting them all. A website whose start shows only its header and footer imports them from their entries and the other parts from theirs in its lazy pages, so the hero, sections, cards and closing leave its start: 23,210 bytes less in the kit's own such app (#170).
- `@noldova/ui.components.angular`: on a phone, the site header keeps the product's whole name, as long as Commitline's with a version: the theme switch moves into the menu, under the links, at 30rem wide or less, and under 37.5rem when Download is in the bar; an empty `downloadHref` draws no Download, as a null one (#178).
- `@noldova/ui.components.angular`: its peers `@noldova/context.core` and `@noldova/context.exceptions` need 0.0.18 or later, below 0.1.0, instead of 0.0.13 or later (#163, #169, #174, #176).
- Internal, with no change to the packages: the specs give the kit's resize observers their own through an injected token rather than replacing the page's `ResizeObserver` (#164); a draft turning ready runs each commit's checks once (#172); the workflows' pins on .github move to v2.52.0 (#167).

## 0.0.35

0.0.35 was released from main after #159's merge, so it also holds #140, #155, #158 and #159, below.

- `@noldova/ui.components.angular`: the site's card grid takes `columns`, the number of columns on a screen 75rem and wider, two below 75rem and one below 47.5rem; the last card spans the columns its row leaves, so seven cards in four columns stand four and three, the last across two. Null, the default, keeps the auto-fit grid. With `copy` unset, the site section draws the content projected with `nolSiteSectionCopy` in the copy's place and style, each element with the `nol-site-section-copy-line` class a line, as the card does with `nolSiteCardText` (#142).
- `@noldova/ui.components.angular`: `input[nol-text-field]` takes `quiet`, the quiet search look for a site's header: a transparent border at the plain field's width, so its size and text stay where a plain field's are, the window fill, and a muted placeholder that keeps 4.5:1 on it; focus, an invalid entry and a disabled field look as on a plain field, and forced colors draw the plain field. The docs site's search uses it in a `nol-text-field-box` with the `search` glyph (#135).
- `@noldova/ui.components.angular` (breaking): `AnchoredOverlay.placedBoxes` gives a `PlacedBoxes`, with `origin` and `pane`, in place of a pair of boxes. To migrate, read `boxes.origin` for `boxes[0]` and `boxes.pane` for `boxes[1]` (#144).
- `@noldova/ui.components.angular`: a prerendered theme switch draws as chosen the pill the root's `data-nol-theme-mode` names, as a site's head script sets it from the saved choice, or System when it names none, so the switch and the page agree before the page hydrates (#140).
- `@noldova/ui.components.angular`: its peers `@noldova/context.core` and `@noldova/context.exceptions` need 0.0.13 or later, below 0.1.0, instead of 0.0.12 or later (#158).
- Internal, with no change to the packages: the menu group's dropping of a pending fit has a spec (#159); the workflows' pins on .github move to v2.51.2 (#155).

## 0.0.34

- `@noldova/ui.components.angular` (breaking): the main entry no longer exports `SiteHeaderComponent`, `SiteFooterComponent` or `SiteSearchDirective`; a site imports them from `@noldova/ui.components.angular/site`, which also exports everything else a site's frame uses (`SiteLink`, `SiteLinkGroup`, `SiteSocialLink`, `SiteWordmarkSize`, the parts and models), so a site that imports all of them from it no longer needs the main entry for its frame. The site's parts load their tooltips' code after the first render, so a website that takes them from the site entry starts with none of the Angular CDK; their selectors, inputs, look and tooltip timing are the same (#139).
- `@noldova/ui.components.angular` (breaking): `IconName`, the names of the kit's icon set, generated with `IconNames.all`. These take it in place of `string`: the `icon` of `IconButtonComponent`, `MenuItemComponent`, `QuickInputComponent`, `SectionHeaderComponent`, `SplitButtonComponent`, `TabComponent`, `TextFieldBoxComponent` and `ToolbarButtonComponent`; `TabComponent.imageGlyph`; `IconChooserComponent.value` and `names`; the icon of `SelectOption`, `QuickInputItem` and `TreeNode` (and `TreeNode.open`); the glyph of `LinkReferenceAction`, `TabMarker` and `TabStatus`; and `IconNames.all`, now `readonly IconName[]`. An app that keeps an icon in a `string` types it `IconName`. A name the font draws only as an alias, such as `expand_more`, is not an `IconName`: use the package's name, `keyboard_arrow_down`. `LinkReferenceAction` still refuses a blank glyph at run time, since one can still come from untyped data (#130).
- `@noldova/ui.components.angular`: the page parts a Noldova website's pages share, in the `site` entry: a hero (`nol-site-hero`), a section heading (`nol-site-section`), numbered cards (`nol-site-card-grid` and `nol-site-card`) and a closing (`nol-site-closing`), with the `SiteAction` and `SiteShot` models and their properties, `--nol-site-*`, in `styles/site.css`, which `styles/kit.css` imports. The header and footer take `homeLabel`, which names the home link, and `wordmarkSize` (`SiteWordmarkSize`): `Small`, the default, or `Large`, for a product's own wordmark, drawn as high as TeamRun's header draws its own (#126).
- `@noldova/ui.components.angular`: every site's header and footer have one look, TeamRun's: the header on the window color, 5.125rem high (4.25rem on a phone), its links centred between the lockup and the actions, then the search, the theme switch, the social links and Download; the social links are 2rem squares named by `aria-label` with the native `title`, no longer with `nolTooltip`; the theme switch's pills are 2rem, the chosen one on the panel color with its glyph in the accent color; the footer holds the lockup, its line and the notice at the start and the link groups at the end, a footer link can take an `icon`, and the bottom row is gone, projected content following the notice. The choice pills take four optional properties, `--nol-choice-pill-radius`, `--nol-choice-pill-selected`, `--nol-choice-pill-selected-shadow` and `--nol-choice-pill-selected-icon`, each falling back to their look before (#126).
- Internal, with no change to the packages: the docs site is framed with the kit's site header and footer (#122); the tuples and anonymous types left in the files #118 touched are named (#133); the avatar initials fitter, the gallery reference item and the icon chooser cell have mirrored specs (#141); the socket census reads the rest when a loaded machine stops `tasklist` or `netsh` at the limit (#131); the workflows' pins on `.github` move to v2.50.1 and then v2.51.0 (#146, #148).

## 0.0.33

- `@noldova/ui.components.angular`: a `site` entry, `@noldova/ui.components.angular/site`, holds the site header and footer and the parts they show, so a website that takes them from it starts without the rest of the kit, such as the code block and its highlighter (#118).
- `@noldova/ui.components.angular`: the site header takes an optional `icon`, and `iconDark` for dark mode, drawn before the wordmark, 1.75rem square and 0.75rem from it; below 30rem it hides Download from the bar, and the open phone menu still shows it. Each social mark is pure black in light mode and pure white in dark, and every target in the header and footer is at least 1.5rem, the theme switch's pills 1.5rem boxes drawing their 1.25rem faces (#118).
- `@noldova/ui.components.angular`: the site header stays opaque at the top of the page and turns translucent once the page scrolls under it, its panel color 92% opaque over a blurred backdrop, so every color on it keeps its contrast, as measured in the kit's default theme; it stays opaque with its phone menu or search open, when the visitor asks for reduced transparency, and where the browser can't blur. `SiteHeaderComponent` gains a documented public constructor (#124).
- `@noldova/ui.components.angular`: `SelectOption` no longer checks its icon against the kit's icon list, or its icon color, when it is made, so the list, about 71 kB, leaves a website's start. Where it threw before, it now takes the value with no error: an icon name outside the list draws as its name, and an icon color that is neither a swatch nor `#rrggbb` or `#rgb` draws in the text color (#118).
- `@noldova/ui.components.angular`: the link reference chip has an in-line variant for a line cut with an ellipsis, `isInline`: the chip flows as text in the line, so the line's ellipsis cuts inside the chip's text (#113).
- Internal, with no change to the packages: the workflows' pins move to .github's v2.50.0 (#115).

## 0.0.32

- `@noldova/ui.components.angular`: the site header and footer every Noldova website shares, `nol-site-header` and `nol-site-footer`, in the company, product and documentation variants, at desktop and phone widths, in light and dark: the header is the page's sticky banner with a skip link, the lockup, the site's links, its search (`SiteSearchDirective`), its social links, a Light, Dark and System theme switch saved under `noldova-theme` and a Download button, and a menu at phone width; the footer is the page's content info with the lockup, the link groups and the notice. Their links are `SiteLink`, `SiteLinkGroup` and `SiteSocialLink`, and the choice pills gain `iconOnly`, which draws each choice as its icon with its title as the tooltip. A site sets `data-nol-theme-mode` from `noldova-theme` in its own head script, as the specifications say (#98).
- `@noldova/ui.components.angular`: a code block and its shell run output render on the server, as when a site prerenders a page, with the block's code in the HTML; the browser renders the block again from its inputs, measures it and colors it (#103). `provideCodeHighlighting({ preload })` preloads only in the browser, and starts no highlighting worker on the server (#109).
- `@noldova/ui.components.angular`: a highlighting worker that says nothing for 10 seconds while a request waits is given up and reported once to the app's `ErrorHandler`; the code that waited on it shows plain (#77).
- `@noldova/ui.components.angular`: the diff view ends a review wait only on the answer to its own request. `DiffReviewRequest` gains `id`, its constructor's first parameter, `reviewRequested` emits it, and the new input `answeredRequests` names the requests the bound `reviews` answers (#91). An app that makes a `DiffReviewRequest` itself passes the id first.
- `@noldova/ui.components.angular`: the checkbox and the radio take `label`, which names a box or radio with no text (#99).
- `@noldova/ui.components.angular`: on a narrow canvas the toolbar wraps its controls onto further rows, in both placements (#94), and the overview map narrows in the content's proportions and stays inside the canvas, hiding when a floating map has no room above the toolbar (#100).
- `@noldova/ui.components.angular`: small fixes (#84): a tab takes the focus back after editing only when its field had it; the choice pills follow right to left and ignore arrow keys held with a modifier; the theme painter refuses a theme before it paints any of it; a permission card keeps the focus through a new pending request; a Markdown cut never splits a character; an avatar's initial is the name's first grapheme; a message time's days are calendar days; a progress fraction that isn't a number is unknown.
- `@noldova/ui.components.angular`: a Copy that settles after its code block, message or tool call is gone shows nothing (#80), and a code block whose language has spaces around it offers Run, as it is colored (#81).
- Internal, with no change to the packages: the gallery's States demo shows its done and not-planned issues with their own states (#85); the docs menu's group headings are at level 2 (#99); the kit's scripts and three large specs check with context.core (#106, #107); test diagnostics for resource errors and empty language samples (#75, #76) and a refused module request's port from below the system's range (#102); the workflows' pins on .github move to v2.47.0 (#83, #93, #96, #105), and the newest-context check stops reading the registry outputs .github v2.44.0 removed (#90).

## 0.0.31

- `@noldova/ui.components.angular`: the canvas's dot grid takes its dot size, gap and color as inputs on `CanvasComponent`: `dotSize` and `dotGap`, CSS lengths, 1px and 1.5rem by default, and `dotColor`, a CSS color, `var(--nol-menu-border)` by default, so an app that sets none sees no change. The grid keeps its size at every zoom, and forced colors still drop it.
- `@noldova/ui.components.angular`: a canvas that fills a whole pane can float its controls and drop its card. `controlsPlacement`, a new `CanvasControlsPlacement`, is `Edges` by default, as before, or `Floating`: the toolbar `space-3` inside the canvas's bottom-right corner, the overview map `space-3` above it, and no hint, with Fit leaving them clear. `isFlush` takes off the canvas's border and radius and puts it on the panel surface rather than the window surface. The docs site's canvas page shows both.
- `@noldova/ui.components.angular`: the quick input has an embedded look for an owner's own popup: with `isEmbedded` it draws no card of its own, with no border, radius, background, shadow or top margin, at its container's full width and at most its height. Its floating card is unchanged by default. The docs site's quick input page shows it.

## 0.0.30

- `@noldova/ui.components.angular`: a streaming reply reveals its text on every frame that has text to show, rather than in bursts about 50 ms apart, so it flows instead of jumping forward in steps. The gap is now an input in milliseconds, `revealBurst`, 0 by default, on the message (`MessageComponent`) and the Markdown view (`MarkdownViewComponent`), which pass it to the reveal; a positive value, such as 48 for every third frame at 60 Hz, shows more at most once per that many milliseconds, as before. Once the stream ends, the rest shows every frame either way, catching up within about 60 ms. `TextReveal` takes it as an optional third argument, `burst`, also 0 by default.
- `@noldova/ui.components.angular`: a feed opened at a saved position whose row was moved by rows added before it, and whose page loads after the page of its old index, now opens at that row: it keeps the saved key until the page holding it loads, then moves to the row, instead of staying on whatever row then had the old index, which a later reported position would have saved over the real one.

## 0.0.29

- `@noldova/ui.components.angular`: the link reference chip and a work item's state are exported, so an app can show a reference outside a Markdown view, such as in a list row, a table cell or a commit subject: `a[nol-link-reference-chip]` (`LinkReferenceChipComponent`) takes the `reference` and emits `linkActivate` and `linkMenu` as in a Markdown view, opens its card the same way, and has `isShown`, `show()` and `hide()`; `nol-link-reference-work-item-state` (`LinkReferenceWorkItemStateComponent`) takes the `state` and draws its dot and label after the chip. The app binds the chip's `href` and handles its click. The chip now draws its own link color and underline, `--nol-link` underlined at 45% of it, and `LinkText` under forced colors, so it looks the same outside a Markdown view as inside one, where it is unchanged. The docs site has a page for each.

## 0.0.28

0.0.28 was released at #54's merge, so it also holds that pull request's change, the internal one below.

- `@noldova/ui.components.angular`: a Markdown view reads a paragraph of math or HTML openers that never close in time that grows with its length, not with its square: inline math remembers, for each closing delimiter, where none follows, and the text references find HTML tags in one forward scan that remembers where each kind's close is missing. A long message full of unclosed `\(`, `$`, `<?`, `<!--` or `<!` no longer holds the page for seconds, and a streaming message no longer repeats that cost on each update. Rendering is unchanged.
- Internal, with no change to the packages: the docs site's spec run prints each test as it ends (#52), and a setup spec polls for the font sanitizer's reason after the decode warning, which once arrived late on Windows arm64 (#54).

## 0.0.27

- `@noldova/ui.components.angular`: a select's options can show an icon before their title: `SelectOption` takes `icon`, a Material Symbols name, and `iconColor`, a kit swatch name such as `teal` or a `#rrggbb` or `#rgb` color, as `ColorChoices` takes it, both optional after `isDisabled`. The select draws the icon before the title in the list and on its button while the option is chosen, at the kit's icon size and centred on the title's line, in its color or the text color, and in forced colors in the system color its row's title takes; it is hidden from assistive technology, so the option's name stays its title. The constructor refuses an icon outside `IconNames.all` and a color that is neither a swatch nor such a color.
- `@noldova/ui.components.angular`: a Markdown view's inline math stays inside its own line: it is clipped to its own box, at most the view's width, so nothing a formula draws covers the text around it, and a long formula wraps inside that box. A formula with `\smash`, `\raisebox`, `\llap`, `\rlap`, `\clap`, `\mathllap`, `\mathrlap` or `\mathclap`, or with a negative `\kern`, `\mkern`, `\mskip`, `\hskip`, `\hspace` or `\vspace`, shows its source instead.
- `@noldova/ui.components.angular`: a color chooser keeps its height while its contrast warning comes and goes: the room below its group always holds the longest warning, so a color dragged, typed or chosen across the contrast limit no longer moves what follows it, such as a dialog's footer.
- `@noldova/ui.components.angular`: a disabled or aria-disabled button and icon button keep their keyboard focus outline at full strength: they fade their fill, border and contents together, and look as before apart from the outline. An aria-disabled control stays focusable, such as a disabled split button's main half, and its outline had faded with it.
- Internal, with no change to the packages: the workflows' pins on `.github` move to v2.41.5 and then v2.42.0 (#39, #42).

## 0.0.26

- `@noldova/ui.components.angular`: an icon chooser, `nol-icon-chooser` (`IconChooserComponent`): a search field over a grid of the kit's Material Symbols, with an optional "No icon" first, for choosing one icon or none. The search keeps the names that hold every word typed. The grid is a listbox: the arrow keys, Page Up, Page Down, Home and End move through it; Enter, Space or a click chooses; a letter typed in the grid moves to the search field, and Arrow Down there moves back. It renders only the rows in view and a few around them, so the whole set of about 3,900 icons stays fast, and it brings the chosen icon into view when it starts and when the keyboard brings the focus in. Its `value` is a model and its `touch` output fires when the focus leaves it, so it works with `[(value)]` and with a signal forms `[formField]`; it also takes `label`, `names`, `disabled` and `allowNone`, true by default, which offers "No icon", whose value is null. `IconNames.all` lists the set's names, and three tokens size it: `--nol-icon-chooser-cell`, `--nol-icon-chooser-glyph` and `--nol-icon-chooser-height`.
- `@noldova/ui.components.angular`: a color chooser, `nol-color-chooser` (`ColorChooserComponent`): a radio group of eight swatches from the kit's palette and Custom, with None first when `allowNone` is true (false by default), whose value is a `ColorSwatch` name such as `"teal"`, a custom `#RRGGBB`, or null for none, so a stored swatch follows the theme and mode. Custom opens a color picker, `nol-color-picker` (`ColorPickerComponent`), with a saturation and brightness area, a hue slider and a hex field. A custom color under 3:1 against the window, panel, raised or card surface in either mode shows a warning naming the modes it fails in, without blocking the choice. It works with `[(value)]` and with a signal forms `[formField]`, through its `touch` output, and four tokens size it: `--nol-color-swatch-size`, `--nol-color-area-height`, `--nol-color-slider-height` and `--nol-color-picker-width`. `ColorChoices` resolves a value to its color and CSS and lists the modes a custom color fails in. Eight swatch colors, `--nol-swatch-blue` to `--nol-swatch-purple`, fall back to `author-1` to `author-8` in a theme without them, and a field message has a new `Warning` kind, `FieldMessageKind.Warning`.
- `@noldova/ui.components.angular`: a press on a control inside a canvas, by mouse, touch or pen, keeps it under the pointer instead of panning it into view, so a control partly under the canvas's edge takes the click; the keyboard or a program moving the focus still pans it into the free area.
- `@noldova/ui.components.angular`: an overlay anchored on an item inside a canvas follows the canvas's pans and zooms, so a popover, tooltip, menu or select opened on a card stays beside it as the canvas moves it. It closes once a pan takes its origin out of the canvas's free area, as it does when a scroll moves its origin, and an overlay holding the focus then hands it to the canvas.
- `@noldova/ui.components.angular`: its peers `@noldova/context.core` and `@noldova/context.exceptions` need 0.0.12 or later, below 0.1.0, instead of 0.0.10 or later.
- Internal, with no change to the packages: the kit's pixel captures fail, naming it, when their document holds a selection, after a select-all in one spec painted over captures in others (#380).

## 0.0.25

- `@noldova/ui.components.angular`: a section header takes actions at its end: a button marked `nolSectionHeaderAction` (`SectionHeaderActionDirective`) inside `nol-section-header`, such as an icon button that adds to the group, sits 0.25rem from the header's end on the label's first line, before the label in right-to-left text, and a long label wraps before it. The actions keep their place hidden until the pointer is over the header or the focus is inside it, and always show under forced colors and where the pointer can't hover. A click on an action doesn't fold the group.
- `@noldova/ui.components.angular`: a toolbar's Left and Right follow its text direction, as a tree's do, so in right-to-left text Left moves on to the next item; the direction is read at each key, so one set after the toolbar rendered is followed.
- `@noldova/ui.components.angular`: a popover no longer closes on an Escape or a Tab that belongs to an input method's composition, as the dialog, tabs, quick input and the mention field already do.
- Internal, with no change to the packages: the spec run names the modules that failed to load again once it closes (#360), and the workflows' pins on `.github` move to v2.41.4 (#363, #365).

## 0.0.24

0.0.24 was released at #354's merge, so it also holds that pull request's change, the dialog's below.

- `@noldova/ui.components.angular`: a dialog no longer asks to dismiss on an Escape that ends an input method's composition, such as cancelling a conversion in a field, as tabs, quick input and the mention field already do.
- `@noldova/ui.components.angular`: a behaviour change: a checkbox shows only its bound value, `checked`, after the person toggles it, so an unbound `nol-checkbox` no longer ticks itself, and a box whose owner defers the change ticks when the bound value arrives; `checkedChange` emits the value the person asks for. No Noldova consumer is affected.
- `@noldova/ui.components.angular`: three variables the code that uses a meter can set on its element, each unset keeping its look: `--nol-meter-track`, the track's color, which keeps its color in the warning tone; `--nol-meter-text-size`, the text's size; and `--nol-meter-grow`, which at `1` makes the meter as wide as its container, its bar growing to the gap before its text and never narrower than `--nol-meter`.
- `@noldova/ui.components.angular`: four variables the code that uses a popover can set on its `nolPopover` element, each unset keeping the menu's look: `--nol-popover-preferred-width`, still clamped to the overlay bounds, and `--nol-popover-surface`, `--nol-popover-border` and `--nol-popover-text`; a hover card sets them to 18rem, `--nol-hover-widget`, `--nol-hover-widget-border` and `--nol-text`.
- `@noldova/ui.components.angular`: choice pills honour a disabled option: its pill is dimmed and marked `aria-disabled`, a click on it chooses nothing, the arrow keys, Home and End pass over it, and the first enabled pill is the Tab stop when none is checked; under forced colors it shows in `GrayText`.
- Internal, with no change to the packages: the kit's tests read a localhost port the event loop stalled past the connection probe's limit as refused, since the probe counts its limits in event loop turns (#342), and the tool-call spec ends a key's scroll only at a scroll end after its own move (#343).

## 0.0.23

- `@noldova/ui.components.angular`: a new color, `card`, with `--nol-card`, for a card raised on the window's color: white, `#FFFFFF`, in the default theme's light mode and `#2B2B2B` in dark; a theme without it falls back to `raised`. `--nol-raised` and every component keep their colors.

## 0.0.22

- `@noldova/ui.components.angular`: a popover trigger can open its popover on hover and keyboard focus instead of a click, with `nolPopoverOpenOn` set to `PopoverOpening.Hover`, for details shown as an item is pointed at or reached by the keyboard. It opens once the pointer has rested on the control for the tooltip's delay, or at once when the keyboard moves the focus to the control, leaving the focus there; Enter or Space then moves the focus into it, and on a link only Space does, so Enter still follows the link. The pointer can cross between the control and the popover without closing it, which closes after the tooltip's hide delay once the pointer, or the focus that opened it, has left both. Touch opens and closes it with a tap.
- `@noldova/ui.components.angular`: a canvas finds its items, the elements marked `nolCanvasItem`, inside the components its content renders too, at any depth, and each one added, removed, resized or moved later, while it renders inside the canvas; an item declared inside a canvas within it belongs to that inner canvas's map. The canvas measures its items at most once a frame and at the zoom it draws, so streaming content neither slows it nor leaves its map's boxes off after a zoom. `CanvasBox.equals` compares two boxes.
- `@noldova/ui.components.angular`: its peers `@noldova/context.core` and `@noldova/context.exceptions` need 0.0.10 or later, below 0.1.0, instead of 0.0.9 or later.
- `@noldova/ui.components.angular`: the default theme's bottom dock opens 12.5rem high instead of 16.25rem, with `--nol-dock-bottom-height`.

## 0.0.21

- `@noldova/ui.components.angular`: a pan-and-zoom canvas, `nol-canvas` (`CanvasComponent`), for content larger than its area, such as a chart. It moves and scales one plane of the owner's content between 25% and 200%. The wheel and a trackpad pan; Ctrl or Cmd with the wheel, a trackpad's pinch and two pointers zoom; a drag on the background pans; and the arrow keys, plus, minus and 0 pan, zoom and fit while the canvas has the focus. Its toolbar holds the zoom buttons, the zoom as a percentage, Fit, 100% and the map's toggle. `fitAlignment` (`CanvasFitAlignment`) puts the fitted content in the middle or at the top of the free area, and `view` and `centreOn` let the owner read and move the view. An element marked `nolCanvasItem` (`CanvasItemDirective`) shows as a box on the overview map, `nol-canvas-map` (`CanvasMapComponent`), where a press centres that spot and a drag moves the view. A focused element outside the free area is panned into view. `CanvasView`, `CanvasBox` and `CanvasPoint` hold the view's arithmetic for an owner that draws its own canvas.

## 0.0.20

- `@noldova/ui.components.angular`: a tab's rename field no longer reports its text when the focus moves into a kit menu opened on it, such as its context menu: the field has the focus back when that menu closes and the rename goes on, and the text is reported once the focus goes from the menu anywhere else.
- `@noldova/ui.components.angular`: disabling a select closes its open list, returning the focus to the button when the list held it, so nothing can be chosen from it, also when the select is disabled through `setInput` before the next change detection. A disabled select's button is marked `aria-disabled` rather than `disabled`, as a disabled checkbox or choice row is, so it stays focusable and a select that turns disabled while it holds the focus keeps it; a click, Enter or Space on it opens nothing.
- `@noldova/ui.components.angular`: Retry chosen from the keyboard in a virtual list's failed read moves the focus into the list, to its tab stop row when that is in view, else to the first row in view without scrolling, or, in a feed, to the feed, so the focus no longer falls to the page; when the read fails again the focus goes back to Retry, never from a control outside the list that took it. A clicked Retry leaves the focus where the click put it.
- `@noldova/ui.components.angular`: when a toolbar's focused item leaves with no item left, the toolbar lets the focus go, so items added later no longer take the focus from the page.
- `@noldova/ui.components.angular`: its peers `@noldova/context.core` and `@noldova/context.exceptions` need 0.0.9 or later, below 0.1.0, instead of 0.0.8 or later.

## 0.0.19

- `@noldova/ui.components.angular`: a context-menu trigger leaves a right click, the ContextMenu key and Shift+F10 on an editable field under its host, a textarea, an `input` that takes text or editable content, to the field: it opens no menu and neither prevents nor stops the event, so the field keeps its own edit menu, such as a tab's rename field.
- `@noldova/ui.components.angular`: a quick input takes a new optional input, `itemsQuery`, the query its items answer. An owner that finds results asynchronously, such as a search over files, gives it, exactly as typed and for a failed or empty search too, and Enter then waits for the typed query's results before it chooses, until typing or Escape drops the wait. Without it Enter chooses after the next render, as before.
- `@noldova/ui.components.angular`: while a person composes text with an input method, such as Japanese, the quick input leaves Enter, the arrows and Escape to the field, and the quick input, the mention field and a tab's label field also leave to it the Enter that commits a conversion, which Safari sends just after the composition ends.
- `@noldova/ui.components.angular`: `MessageText` takes an optional `key`, a third constructor argument. A message keeps a keyed text in its element when blocks before it go, so an app that folds a reply's earlier paragraphs away keeps the reader's paragraph in place; texts with no key are drawn by their place, as before.
- `@noldova/ui.components.angular`: a menu reaches its items with the arrows, Home, End and type-ahead in the order they show, so a group action comes before its group's rows wherever the template writes it, and a menu with no row checked opens on its first row, never a group action.
- `@noldova/ui.components.angular`: four controls pass the focus on when the focused element goes, instead of leaving it to the page: the feed's viewport takes it when Jump to latest hides or the owner replaces the feed under a focused article, a toolbar's new tab stop when its focused item is removed, and a diff file's first line once the lines its focused Load diff button loads have rendered.
- `@noldova/ui.components.angular`: when the focused row leaves a tree that has the focus, the next row takes the focus, or the row before it when the row was the last, so the arrow keys go on from there; before, the focus fell to the page. It never takes the focus from another element that took it first.
- `@noldova/ui.components.angular`: Escape without a modifier asks the owner of a dialog opened through `DialogService` to dismiss it also when the dialog's container has the focus, as after a click on its text; before, Escape there did nothing.
- `@noldova/ui.components.angular`: an unavailable toolbar button ignores clicks, middle clicks, Enter, Space and, when it opens a menu, the up and down arrows, so neither its owner's handler nor its menu hears them; it stays focusable.
- `@noldova/ui.components.angular`: a tree in a right-to-left container on a left-to-right page swaps Left and Right, as it does on a right-to-left page.
- `@noldova/ui.components.angular`: in a browser without the CSS Highlight API, a code block's finished lines show their token colors; 0.0.18's rules dropped them there, so its finished lines showed plain.
- `@noldova/ui.components.angular/testing`: `KitStylesheetFixture`'s report of a font face that failed to load names the server's `Content-Length` and, after each source's answer, what the page's own load of it got: its status, its body's size and its time, or that it left no timing entry, so a short body tells a failed request from a font the browser couldn't decode.

## 0.0.18

- `@noldova/ui.components.angular`: a code block and a diff view no longer throw in a browser without the CSS Highlight API, such as Safari before 17.2 or Firefox before 140, where their code didn't show. There a code block's growing line shows plain until it ends and turns into spans of its colors, and a diff view's code is plain and its changed characters take no color or forced-colors underline of their own, while its lines keep their added and removed backgrounds and signs. A browser with the API draws both as before.
- `@noldova/ui.components.angular`: a dialog whose opener has left the page by the time it closes, such as a menu's row, a button in a popover that closed, or a control in a dialog that closed first, returns the focus to a fallback instead of the page: the menu's or popover's trigger, the dialog underneath, or a target its owner passes to `DialogService.open` as a new optional third argument, `returnFocus`. It skips a fallback that has left the page, is inert or can't take the focus, such as a disabled one, and leaves the focus where it is when none takes it.
- `@noldova/ui.components.angular`: the terminal output and the mention field follow every theme change: a switch through `data-nol-theme-mode` or the system's light or dark setting, and a subtree painted by `ThemePainter.paint(element)`. Before, the terminal's runs kept the old theme's colors after a mode switch or the system's switch, and the mention field's typed text kept the old color after the system's switch or a painted subtree.
- `@noldova/ui.components.angular/testing`: `AppearanceFixture.parkPointerAsync` moves the pointer off the page, just outside the window's top left corner, so nothing in the page is hovered, and still shows its small element in that corner for a later move away; it fails when something in the page is still hovered after the move.

## 0.0.17

- `@noldova/ui.components.angular`: a new look token, `--nol-section-header-space-above`, sets the space above every section header but the first in its container. It is `var(--nol-space-3)`, 0.75rem, by default, so every header looks as before; a view whose rows sit closer, such as a chat list at 0.25rem, sets it on its own element for the headers inside it, and a theme can set it like its other look keys.

## 0.0.16

- `@noldova/ui.components.angular`: Angular's build tools, `@angular/build` and `@angular/cli`, move from 22.2.8 to 22.3.0, their newest, at the kit's Angular version; an app that installs them at the kit's pin, as the kit's README says, moves them to 22.3.0 with it.
- `@noldova/ui.components.angular`: three new entry points, so the kit's parts that only a lazy page uses stay out of an app's start: `@noldova/ui.components.angular/button`, with `ButtonComponent`, `ButtonSize` and `ButtonVariant`, and `@noldova/ui.components.angular/typography`, with `Typography`, `TypographyPainter`, `TypographySizing` and `ThemeMode`, for the start, and `@noldova/ui.components.angular/code-block`, with `CodeBlockComponent`, `ShellRunOutputDirective`, `ShellRun`, `ShellRunState` and `IShellRunOutputContext`, for a lazy page. An app whose start imports anything from the main entry gets in its start every part of the kit any of its pages uses, so its start imports these instead, as the README's Lazy pages says. The main entry still exports the same classes, so nothing an app imports today moves.

## 0.0.15

0.0.14 was tagged but never published: its release stopped before the publish, since Angular 22.3.0 came out with no release of its build tools at that version, which the release's build asked for. This version holds what 0.0.14 would have, and the release's build now adds the build tools at the kit's own pin of them.

- `@noldova/ui.components.angular`: its Angular peers, `@angular/common`, `@angular/core`, `@angular/forms` and `@angular/platform-browser`, move from 22.2.6 to 22.3.0, Angular's newest. Since the kit names them exactly, an app moves its own Angular packages to 22.3.0 with it. Angular's build tools, `@angular/build` and `@angular/cli`, move from 22.2.7 to 22.2.8, their newest, which takes Angular 22.3.0, and the kit's `@angular/cdk` stays at 22.3.0.

## 0.0.13

- `@noldova/ui.components.angular`: its `@angular/cdk` dependency moves from 22.2.7 to 22.3.0, the CDK's newest, which it published apart from Angular's; its peers are unchanged, so the kit's Angular stays at 22.2.6. An app that installs `@angular/cdk` itself moves it to 22.3.0 with the kit.

## 0.0.12

- `@noldova/ui.components.angular`: twelve new size tokens, each the value a module window writes today as a literal, so nothing such a window draws moves when it takes them. Ten are look tokens, in `theme.css`, `DefaultTheme` and `Resources.lookTokens`: `--nol-space-half` (0.125rem), between a row's two lines of text; `--nol-count-gap` (0.25em), between an inline count's numbers; `--nol-view-padding-inline` (0.625rem), a card's, row's or panel's inline padding, the twin of `--nol-view-padding-block`; `--nol-view-gap` (0.625rem), between a panel's blocks; `--nol-nested-row-indent` (2.25rem), a nested list row's start; `--nol-empty-icon` (1.25rem), an empty state's icon; `--nol-text-area-min-height`, three lines of a text field with its padding and border, `calc(3 * var(--nol-line-panel) + 2 * var(--nol-field-padding) + 2 * var(--nol-border-width))`, 4.25rem at the default panel size; `--nol-list-max-height` (18rem), a menu-like list's scroll height; and `--nol-diff-view-max-height` (24rem) and `--nol-diff-view-padding-block` (0.375rem), an inline diff's scroll height and inset. Two are in `base.css`, beside the other text sizes: `--nol-text-display` (1.75rem) and `--nol-letter-spacing-display` (0.12em). A custom theme can set the look tokens as it sets the others.
- `@noldova/ui.components.angular`: a click on a resizing control in a feed, one marked `data-nol-resizes-row`, holds its row with no timer; before, the hold ended after a second of wall time, so a row whose growth came later than that, such as after a long task on the page, moved. The hold still ends when a measure changes that row or the reader moves the view; otherwise it ends once a frame is laid out after the one that drew the click's change, two frames after the click. A control whose row changes only once the app answers, such as a tool call's Retry or a diff's hunk expanders, is marked `data-nol-resizes-row="later"`, and its hold lasts until the row changes or the reader moves the view; an app marks its own such controls the same way.
- `@noldova/ui.components.angular`: the code highlighters on a page share one cache of a grammar's compiled patterns, so a later highlighter of a grammar the page already highlighted takes about 2 ms to warm instead of about 40. The page keeps every compiled pattern for its life. The first highlight is unchanged.
- `@noldova/ui.components.angular/testing`: `PointerFixture.hoverAsync` takes an optional `IPointerHoverOptions`, a new interface, whose `isForced`, false by default, moves the pointer at once without waiting for the target to be visible, still and enabled, for a target the test knows is laid out and still.
- `@noldova/ui.components.angular/testing`: `AppearanceFixture.expectThumbRevealsOnHoverAsync` no longer polls the thumb: before reading each state, once, it waits until the area shows no scroll's reveal and runs no transition, and it rejects, naming what still ran, when a wait runs past 15 seconds.
- `@noldova/ui.components.angular`: its peers `@noldova/context.core` and `@noldova/context.exceptions` need 0.0.8 or later, below 0.1.0, instead of 0.0.7 or later.

## 0.0.11

- `@noldova/ui.components.angular`: every `nol-avatar` is a circle, at the normal, small, icon button, icon and byline sizes; before, all but the byline size were rounded squares. Sizes and colors are unchanged. The image is clipped to the circle, the unavailable avatar's dimming covers it and the forced-colors edge runs round it, and initials are scaled so their letters fit inside the circle.
- `@noldova/ui.components.angular`: `nol-configuration-table` takes an opt-in `density` input, `ConfigurationTableDensity.Normal` by default or `ConfigurationTableDensity.Compact`, a new enum. Compact puts the heading's row, the explanation and the table `space-1` (0.25rem) apart, draws the explanation in `text-muted`, gives the cells 0.375rem padding (the header's cells `space-1` above and below), keeping no padding on each row's outer sides, and sets every cell at the top of its row. Without the input, or with `Normal`, the table draws as before.
- `@noldova/ui.components.angular`: `UiComponentsException`, new in the main entry, extends context's `Exception`, and the kit's seven exceptions (`CodeHighlightingException`, `DiffException`, `LinkReferenceException`, `MarkdownException`, `ThemeException`, `TreeMoveException`, `VirtualListException`) now extend it. Each is still an `Exception` with the same name, constructor and messages, so code that catches `Exception` or a specific exception behaves as before.
- `@noldova/ui.components.angular`: decoding a `MarkdownLink` or a `MentionValue` handles only a broken encoding, `URIError`, and math rendering only a formula KaTeX can't read, its `ParseError`; any other error is now rethrown instead of being taken as one of those. In the testing entry, `KitStylesheetFixture` likewise handles only the page's `SecurityError` when it reads a stylesheet's rules, and only a network `TypeError` or its own deadline's `AbortError` when it asks a source's server.
- `@noldova/ui.components.angular`: its peers `@noldova/context.core` and `@noldova/context.exceptions` need 0.0.7 or later, below 0.1.0, instead of 0.0.2 or later.
- `@noldova/ui.components.angular`: the package has a description, which npm shows.

## 0.0.10

- `@noldova/ui.components.angular`: `ng-template nolMessageSlot` takes `nolMessageSlotAttached`, false by default. An attached slot is drawn `space-1` (0.25rem) after the part before it instead of the `space-2` (0.5rem) gap between a message's parts, and the part after it stays `space-2` after it. A slot that is the message's first part, or that has only empty slots before it, is drawn as an unattached one. A slot's own roots keep `space-2` between them, and switching the input keeps the slot's view and the focus inside it. Each part of the message's content now has its own wrapper, spaced by a margin instead of the content's gap, and a slot that draws nothing, or has no template, still adds no gap.
- `@noldova/ui.components.angular`: `nol-toolbar-button`'s `isPressedWhileOpen` no longer needs `hasMenu`. An icon-only button that opens a menu, such as a toolbar's More, draws its pressed look while its menu is open with no chevron, keeping its square. Its menu trigger still marks `aria-haspopup` and `aria-expanded`.

## 0.0.9

- `@noldova/ui.components.angular`: a menu trigger no longer keeps `aria-controls` naming its menu once that menu has closed, as it did after a submenu's row closed the menus with no change detection while they were open, such as in a spec that clicks the trigger, the submenu's row and its row in turn. The trigger now forgets its menu whenever the menu's overlay closes.
- `@noldova/ui.components.angular`: `nol-completion-list`, `CompletionListComponent` with `CompletionChoice(label, note)`: a listbox of completion choices for a field that keeps the focus, such as commands after a slash or names in code. The host is the listbox with the owner's id and name, each option is `<listId>-option-<index>` (`CompletionListComponent.optionId`) named by its label and note, and the active one is marked selected and kept in view; a click emits the choice the owner gave, and a press never takes the focus from the field. It draws the menu's box and the menu item's rows, the active row in the hover fill, sets no position, z-index or width, and is at most twelve rows high, or `maxHeight` in CSS pixels when less; `isCode` shows the labels in the code font.

## 0.0.8

- `@noldova/ui.components.angular`: a menu trigger, a context menu's host and a submenu's row name their menu in `aria-controls` only while it is open; before, they kept naming a menu that had closed and was no longer in the document.

## 0.0.7

- `@noldova/ui.components.angular`: `ButtonVariant.Accent`, the accent chip look for `nol-button`, for an action on a card that names what is shown, such as a page card's Open while its page is open: the chip's height and side padding, the `selected` fill with a `text` label and no visible border, the toolbar hover over that fill under the pointer, the button's focus outline and disabled look, and under forced colors a `ButtonText` border and label, or `GrayText` while disabled. It keeps the chip's height at the compact size.
- `@noldova/ui.components.angular`: `ToolCall` takes an optional `note`, such as "waiting for your answer", which the card draws after the title inside the same truncating text: a ` · ` separator and the note in `text-muted` at the title's size, or `GrayText` under forced colors. The toggle's accessible name and the title's tooltip read the title and the note together.
- `@noldova/ui.components.angular`: a terminal can show the dark terminal look inside the light theme: the `nol-terminal-dark` class on an element around it maps every `--nol-terminal-*` token to a new `--nol-terminal-dark-*` twin, which the default theme gives its dark mode's terminal colors in both modes and a custom theme can set. Under forced colors the scope keeps the system's colors. `nol-terminal-output` follows the class when it's added or removed.
- `@noldova/ui.components.angular`: `isPressedWhileOpen` on a toolbar button with a menu draws the pressed fill while its menu is open, and its idle look once it closes; it is opt-in, so other toolbar buttons keep their look.
- `@noldova/ui.components.angular`: two new colors, `warning-background` and `error-background`, for a band under `warning` or `error` text, both `Canvas` under forced colors.
- `@noldova/ui.components.angular`: `uppercase` on `nol-menu-group` draws its label in capitals in the uppercase section header's look, at the kit's 12px small size; the group's accessible name stays the label as written.
- `@noldova/ui.components.angular`: a working tab's leading spinner takes the icon's 1rem box and its 0.25rem gap, so the label no longer moves left while the tab works; the ring stays 0.75rem, centred in the box.

## 0.0.6

- `@noldova/ui.components.angular`: `nol-menu-item` takes `isShowingChevron`, true by default; a row that opens a submenu with it false leaves out its chevron, so its value or shortcut ends at the row's end padding, as a Zoom row showing the page's zoom does. The row still opens its submenu by the pointer, Enter and the arrow key toward its side, and still tells screen readers it opens a menu.
- `@noldova/ui.components.angular`: a collapsible section header's caret is 0.875rem, by the new `--nol-section-header-caret` token, in the header's text color, `text-strong`, or `text` on an uppercase header, rather than 1rem in `icon-color`; under forced colors it takes the label's system color.
- `@noldova/ui.components.angular`: its development pins of Angular's build tools, `@angular/build` and `@angular/cli`, move from 22.2.6 to 22.2.7, their newest patch, which they published apart from Angular's; the kit's Angular stays at 22.2.6. An app can take the build tools at 22.2.7 with the kit, or keep them at 22.2.6.

## 0.0.5

0.0.4 was tagged but never published: its release stopped before the publish, since Angular's newest patch had moved past the kit's. This version holds what 0.0.4 would have, and moves the kit to that patch.

- `@noldova/ui.components.angular`: its Angular peers, `@angular/common`, `@angular/core`, `@angular/forms` and `@angular/platform-browser`, move from 22.2.5 to 22.2.6, Angular's newest patch, and its `@angular/cdk` from 22.2.5 to 22.2.7. Since the kit names them exactly, an app moves its own `@angular/*` packages to 22.2.6 with it, its build tools among them, and its `@angular/cdk` to 22.2.7 if it installs that itself.
- `@noldova/ui.components.angular`: under forced colors, a spinner on a `Highlight` fill shows its arc: a selected tab, a pressed toolbar or icon button, a selected virtual list option and the current menu row set the spinner's arc and ring to `HighlightText`, and an unavailable one, back on `Canvas`, keeps the `Highlight` arc over the `GrayText` ring. A part sets them by `--nol-spinner-forced-arc` and `--nol-spinner-forced-ring`, `Highlight` and `GrayText` when unset, so a spinner on its own looks as before.
- `@noldova/ui.components.angular`: under forced colors, a hovered button's and overlay icon button's dashes sit one border width off the border rather than on it, and a quick input result's matched letters are `CanvasText` unless the result is active, where they took `MarkText`, black on a dark `Canvas`.

## 0.0.3

- `@noldova/ui.components.angular`: a `PermissionRequester` may have no kind, `new PermissionRequester(name)`, and its card then describes and announces it by its name alone. A card whose requester has a kind now announces the name and the kind, such as "Permission request from Build agent, Agent: …", where it announced the name alone. Breaking: `PermissionRequester.kind` is now `string | null`, so code that reads it as a `string` checks for `null` first, such as `requester.kind ?? ""`; code that only constructs requesters with a kind needs no change.
- `@noldova/ui.components.angular`: the permission card's `detailLines` input sets how many lines of details show before Show all, 3 by default, a whole number of at least 1; above 12, the expanded details scroll at that many lines.
- `@noldova/ui.components.angular`: a medium dialog size, `DialogSize.Medium`, 40rem wide by the `--nol-dialog-medium-width` token, between the default and the large size; on a narrower window it shrinks to fit, as the default size does.

## 0.0.2

- `@noldova/ui.components.angular`: moves `markdown-it` to 15.0.3, which fixes a quadratic-time parse of an unterminated link reference definition that the Markdown view could reach (GHSA-gfr2-rv44-r23c), and a quadratic-time parse of inline HTML that the view, with HTML off, could not (GHSA-vfgh-jcmw-g37q).

## 0.0.1

- `@noldova/ui.components.angular`: the first public version of Noldova's interface kit, with its design tokens, fonts, icons and Angular components.
