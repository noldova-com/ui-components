# Documentation site

**Scope:** The kit's shell of a documentation site, its search, its list of a page's sections and its page: their default geometry, the text roles they use, and their surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

A documentation site imports the shell and the page from their own entry, `@noldova/ui.components.angular/site/docs`, which needs `@angular/router`, an optional peer of the package; the site entry leaves them out, so a website without the router can load it.
It loads `styles/site.css` after the kit's own styles and `styles/site-docs.css` after that. `styles/kit.css` doesn't import the second, since it sets the root's scroll padding and the page's text.

## Default geometry

The shell is at least the window's height: the site's header, and under it the menu, the page and the list in columns, across the site's content width and its inset at each side, centred.
The widths below are the window's.

From 48rem the menu is a column of 14rem beside the page, 1.5rem under the header, and stays there while the page scrolls.
The search is over the page's title, across its text, 3rem high, 1.5rem under the header and 1.5rem over the title, and stays under the header with the page passing behind it.
From 75rem the list On this page is a third column of 14rem at the page's other side, its label on the same line as the search and the menu's first link.
The footer stands under the page's text, in line with it.
A menu or a list taller than the window scrolls on its own.

Below 48rem the page has the whole width, and a bar as high as the header's phone height stands under the header with the Pages button, which opens the menu over the page's top.
The search scrolls with the page there, and the list isn't shown.

A menu link is 0.25rem inside at the top and bottom and 0.5rem at the sides, 0.25rem from the next, and a group's heading is a quiet [section header](section-header.md).
A section of the third level is 0.75rem further in on the list than one of the second.
The search's results are 0.25rem under its field, at its width, at most 28rem or 70% of the window high.

## Text roles

The menu, the list and the page's text: 0.875rem on a 1.25rem line, a paragraph on a 1.5 line.
The page's title: `text-heading` at the emphasis weight in `text-strong`.
A menu link: in `text`. A link of the list: in `text-muted`, the current one in `text-strong`, and the list's label in `text-strong` at the emphasis weight.
The search's field: `text-title`, its hint in `text-muted`.
A result: its page's title in `text-strong` at the emphasis weight, and under it the section's heading and at most two lines of the text around the first hit in `text-muted`, each hit in `accent` at the strong weight.

## Surface and behavior

The site projects its header, its router's outlet and its footer into the shell.
A plain click on a header's or footer's link to a page of the site goes through the router; the page's own anchors and other sites stay the browser's.
A page chosen from the header, the footer, the menu, the search or the page's text opens at its top, and a section under the search, also when it is the one shown; the browser's back and forward keep the place they restore, also to a section.
A click with a modifier on any link of the shell is the browser's, and changes nothing on the page.

The menu is a navigation landmark named Pages. It lists the site's groups, the first with no heading, and marks the shown page's link with `aria-current="page"` and the selected fill, `Highlight` in forced colors.
Below 48rem the Pages button opens and closes it, and Escape, pressed in it or on the button, closes it with the focus on the button; choosing a page closes it and moves the focus to the page's title.
It and the header's own menu close each other.

The search reads the pages' text in the browser, split at each heading of the second and third level, also one in a quote or a list, and finds a page when one of its sections, its title and its group together have every word typed, in any order and case.
Pages whose title or group has every word come first and open at their top, then those with a heading that has them, then the rest by how often their text has the words; each page comes once, with its best section.
It is a combobox with a listbox: the arrow keys choose a result, Enter opens it, and Escape closes the list and, pressed again, clears the text.
The list closes too, and keeps the text, once the focus leaves the search, another page opens or a phone's reader scrolls the field under the header; typing or the down arrow opens it again.
The keys an input method takes while it composes are left to it.
It reads the text with the page's own Markdown parser, which `provideMarkdown()` gives; without one it finds titles and groups.

The list On this page has the page's headings of the second and third level, each with a name made from its words, which its address and the search use, and isn't there for a page with none.
A link puts its heading right under the search, or on a phone's width under the bar, and its name in the address; an address with a name does the same, and holds the heading there while the page above it loads, until the reader scrolls, presses a key or touches the page.
The section being read is marked with `aria-current="location"` and a bar of `accent`, twice the border's width, which slides from link to link in 150ms, or moves at once when the system asks for less motion; in forced colors the link's own edge is `Highlight`.

The page draws its Markdown with the kit's Markdown view. A link to a page of the site opens in the same tab through the router, and any other in a new tab.
A picture under `/screenshots/` is drawn at half its pixels, framed by a 1px `border` line with the medium radius. In dark mode its `-dark` file takes its place, and the light one stays when there is none.
