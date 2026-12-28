# The icon font

**Scope:** The rule that makes the kit's icons look alike in size, its table, and how the font is made again.

The icons of Material Symbols fill their box differently, so some look too big beside others and some too small.
`sizes.json` names those that stand out, each with its size in percent of the original drawing.
`build.py` makes `assets/fonts/material-symbols-rounded.woff2` from it: the font of the `material-symbols` package at the kit's settings, optical size 24, weight 300 and grade 0, with these drawings made larger or smaller, and with the fill still free to choose.
A larger drawing is taken from a lighter weight and a smaller one from a heavier, so all lines stay equally thick.
The box, the width and the names stay the same, so nothing in a window moves.

## The rule

- The size of a drawing is the mean of its longest side and the root of the area it covers, its convex hull, in a box of 24.
- Pictures are to be about 17, between 15.5 and 18.6.
  The solid signs play, pause and stop are to be about 13.
- Plain marks stay as they are: plus, cross, check, chevrons, arrows, dots and lines.
- An icon that is another one with an addition, such as `folder_off`, stays, so the shared part is the same in both.
- Before an icon gets a line in the table, look for another one with the same meaning that fits.

`python build.py --list names.txt` measures the icons named in a file, one name in a line, in the original font.

## Build

It needs the repository's `npm ci` and Python with `fonttools` 4.60.1 and `brotli` 1.1.0, both under the MIT License: `python build.py`.
They are used only by hand, on a test machine, when the font is made again; the kit, the apps and CI never depend on them.

It also cuts the documentation site's font from the kit's: the icons named in the site's `public/assets/licenses/README.txt`, so its pages show the kit's sizes and weight.
After `npm run symbols` there, which downloads Google's drawings for the icons the site shows, run `build.py` again.

`record.json` holds the SHA-256 of the files the font was made from, of the font and of the site's.
The Icon font check of `npm test` fails when one of them has changed, such as after a new version of `material-symbols`, until the font is made again.

A name the font doesn't have shows as one icon and never as a word: a question mark in a box, or the icon whose name it begins with, such as `close` for `close_zzz`.
