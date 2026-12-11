# Markdown document, editor and compare

**Scope:** The kit's Markdown document, its editor and its compare: their default geometry, the text roles they use, and their surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

The three come from `@noldova/ui.components.angular/markdown`, with the [Markdown view](markdown-view.md) that draws their preview: `MarkdownDocumentComponent`, `nol-markdown-document`, `MarkdownEditorComponent`, `nol-markdown-editor`, and `MarkdownCompareComponent`, `nol-markdown-compare`.

## Default geometry

The document is the kit's [code block](code-block.md), wrapped, at its geometry: it fills its container's width, and its view, the code or the preview, grows with its text up to the maximum height its owner gives, 22.5rem by default, then scrolls inside.
The preview takes the code's 0.875rem padding on every side.
A document in a taller box, as each side of a compare is, grows its view to fill it.

The editor is the document's box with a field in place of the code: at least 9rem high, up to the maximum height, its height draggable, with the code's padding and no border of its own.
Under the box come the field message, when there is one, then a row of Save, Cancel and the keys' hint at its end, each 0.5rem apart.

The compare sets two documents side by side, 0.75rem apart, each under its title with 0.25rem between them; both are as tall as the taller, up to their maximum height.
Below two columns of 16rem, the second stacks under the first.

## Text role

The source and the field in the code role; the preview in the message role, as the [Markdown view](markdown-view.md) draws it; the header's view name in the label role, muted; a compare's titles in the label role, muted, at the emphasis weight; the keys' hint in the label role, muted.

## Surface and behavior

One view shows at a time.
The header names it, Markdown or Preview, and its toolbar, named Markdown actions, holds Copy, on the document only, then one icon button that switches the view: an eye named Show preview in the code, and a code glyph named Show code in the preview, each its own tooltip; it has no pressed state.
The code, the default, shows the source as written and colors its Markdown once the app's code highlighting has loaded the grammar; the preview draws it with math off.
Copy writes the source as written in either view, and shows Copied as the code block's Copy does.

A document's owner may give an earlier text: the words of the text that differ from it are marked on the added background, in the code as they are and in the preview by their words, found in order, each after the last; texts that share less than half their words' characters, or of which one is longer than 10,000 characters, mark nothing.
Each variable the owner names is marked, as `{name}`, on the selected background in the strong text color, in both views.
Marks are CSS highlights, so they change nothing in the text; they are found again whenever the view draws again, as when the grammar or the parser loads.
In forced colors they take the system's mark colors; a browser without the CSS Highlight API shows none.

The editor's field is named with the editor's label and Markdown, and keeps its text, caret and selection while the preview shows the draft.
Save, Ctrl+Enter or Cmd+Enter save the text in either view, unless it lacks one of the variables the owner requires: then Save is disabled, the field is invalid, and the field message, which describes it, says which, as This text needs {folder} and {teammate}.
An error the owner gives shows in that message's place.
Cancel and Escape cancel; asking before a changed text is thrown away is the owner's.
The hint names the save keys as the owner binds them, Ctrl+Enter by default, then Escape.
The editor's box takes the accent border while focus is inside it, or the system's highlight in forced colors.
