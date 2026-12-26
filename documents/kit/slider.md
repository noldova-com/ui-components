# Slider

**Scope:** The kit's slider: its default geometry, the text role it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

## Default geometry

A track as wide as its container allows, at least `meter`, 4rem, with the value's text `meter-gap`, 0.5rem, after it.
The rail is `meter-height`, 0.25rem, high with fully rounded ends, centered on the thumb, and runs the track's full width; the thumb is a circle `color-slider-height`, 0.75rem, across, the color picker's thumb, whose center reaches both ends of the rail less half its width, so it never sticks out of the track.
The track takes presses over the height of `toolbar-button`, 1.5rem, with the rail and the thumb centered in it.
The text's room holds the widest of the minimum's and the maximum's text, so the track keeps its length as the value changes.

## Text role

Panel, in the muted text color, with tabular figures.

## Surface and behavior

The rail's rest is the accent at 25%, the part from its start to the thumb's center is the accent, and the thumb is the accent inside a ring of the border width twice in the panel color and an outer line of the border width in the strong text color.
Under the pointer the thumb's ring turns the strong text color, and while pressed its ring and outer line turn the accent, so it shows as a solid accent disc; each change is at least 3:1 against the panel color it replaces, and a disabled thumb takes neither.
Keyboard focus is an outline two border widths wide in the accent, one border width outside the thumb, so it sits just outside the outer line.
The thumb has the slider role, named by `label` and described by the elements whose ids `describedBy` gives, if any, with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext`, the value as shown; the text beside the track is hidden from screen readers, which hear the value text.
The value grows from the inline start, so in a right-to-left layout the track fills from the right; the arrow keys move the value by one step, Arrow Up and the arrow toward the inline end up, Arrow Down and the arrow toward the inline start down, Page Up and Page Down by ten steps, and Home and End to the ends; a primary press on the track moves the thumb there and focuses it, and a drag follows the pointer, past the track's ends too, until the release or Escape.
The range is `min` to `max`, 0 to 100 unless set; a signal forms field with `min` and `max` rules sets them.
Every value is a whole number of steps from `min`, never below it or above `max`; a `max` that falls between steps ends the track at the last step below it, and a given value off a step or out of the range shows at the nearest step within it, which the slider reports only once a key or the pointer moves it.
The value's text is the number in the app's locale with as many decimals as the step and the minimum have, or the text that `format` writes, such as `80%`.
A disabled slider marks the thumb `aria-disabled="true"` and dims the track and the text to half opacity, without the pointer cursor; the thumb stays focusable and keys and the pointer change nothing.
Disabling it during a drag ends the drag, which enabling it again doesn't take up.
Under forced colors the rail has a `CanvasText` outline on `Canvas`, the chosen part and the thumb are `CanvasText`, a hovered thumb has a dashed `Highlight` outline of the border width, as every hovered control does, unless it has keyboard focus, whose outline stays, a pressed thumb's outer line is `Highlight`, keyboard focus is a 2px `Highlight` outline, and a disabled slider's chosen part and thumb are `GrayText`.
The slider reports that it was touched when the focus leaves it, so a signal forms field bound to it marks itself touched.
