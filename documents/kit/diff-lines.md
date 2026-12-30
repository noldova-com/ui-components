# Diff lines

**Scope:** The kit's diff lines: their default geometry, the text role they use, and their surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.
What the lines share with the diff view, such as their colors, tints, names and notes, is in [Diff view](diff-view.md).

## Default geometry

Fills its container's width; automatic height; no space above the first line or below the last; lines in a grid of the owner's inset, `--nol-diff-lines-inset`, 1.25rem unless the owner sets another and never less than the sign's room, 0.25rem and three quarters of the code size, and the text, with 0.75rem after it, or side by side the same with the second side's inset 1.25rem; 0.5rem between two hunks.

## Text role

Code for the lines.

## Surface and behavior

The changed lines of one file, for an app that shows them under a row of its own, which already names the file: the diff view's lines without its toolbar, file headers, hunk headers, line numbers and comment targets.
The diff view draws its own files with it.
It is a group named by its owner, such as with the file's path, and each hunk a group in it named "Change 2 of 5".
The part has no surface of its own; an added or removed line's background reaches both of its edges, also past the visible width when it scrolls.
The text starts at the inset, so the owner can line it up with the text of its row, and the + or - sign ends 0.25rem before it; a note starts at the inset too.
With wrap off, long lines scroll sideways, all hunks together; with wrap on, they wrap anywhere.
The whole file is one Tab stop that stays on the line last focused; Up, Down, Home and End move among the lines across the hunks, and Enter does nothing.
A file over the collapse limit, a loading file, an unreadable file and a binary file show the diff view's notes in place of the lines, and Load diff opens that file alone, whose id the owner reads or sets through `revealed`, as in the diff view.
