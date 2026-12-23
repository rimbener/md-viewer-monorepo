# What It Handles

The markdown support in this viewer is hand-written:
`packages/markdown/src/parseBlocks.ts` turns a document into blocks,
`packages/markdown/src/parseInline.ts` turns the text inside them into spans,
and `packages/viewer/src/components/Markdown.tsx` renders the result as DOM.
No markdown dependency is involved. The web app and the desktop app show the
same viewer; the differences between them are in "Where it runs", below.

## Blocks

| Syntax                                 | Notes                                           |
| -------------------------------------- | ----------------------------------------------- |
| `# Heading` … `###### Heading`         | Closing `#`s are optional and trimmed           |
| `Heading` over `===` or `---`          | Setext headings, levels 1 and 2                 |
| Paragraphs                             | Soft line breaks collapse to a space            |
| Two trailing spaces, or a trailing `\` | Hard break — the newline is kept                |
| ` ```lang ` fenced code                | Runs to the end of the document if never closed |
| Four-space indented code               | Language is unset                               |
| `> quoted`                             | Nests, and supports lazy continuation lines     |
| `- item`, `* item`, `+ item`           | Nested lists at any depth                       |
| `1. item`, `3) item`                   | The starting number is preserved                |
| `---`, `***`, `___`                    | Thematic rules                                  |
| GFM tables                             | `:--`, `:-:` and `--:` set per-column alignment |
| `---` front matter                     | Stripped, not rendered                          |

Lists are classified as _tight_ or _loose_: a blank line between two items, or
between blocks inside one item, adds vertical spacing to the whole list. That
matches how the same document reads on GitHub.

## Inline

- `**bold**`, `*italic*`, `***both***`, `~~strikethrough~~`
- `` `code` ``, and ``` ``a ` b`` ``` when the content itself holds a backtick
- `[text](url "title")` links, plus `[text][ref]`, `[ref][]` and `[ref]` resolved
  against `[ref]: url` definitions — the definition lines are removed from the
  rendered output
- `![alt](path)` images
- `<https://example.com>` and `<me@example.com>` autolinks
- Bare `https://…` URLs, without swallowing the trailing sentence punctuation
- Backslash escapes, so `\*not emphasis\*` stays literal
- HTML entities: `&amp;`, `&lt;`, `&nbsp;`, `&#65;`, `&#x41;` and friends

Underscores inside words are left alone, so `some_long_name` survives intact
while `_emphasised_` still works.

A click on a link with a scheme (`https:`, `mailto:` and so on) opens it in
the system browser or mail app. A link to a `.md` or `.mdc` file opens that
file in the viewer: a relative link resolves against the folder of the
document, and a `file:` link gives the path. The file is selected in the
sidebar tree, which reads the folders on the way to it, and Back returns to
the document with the link. In a document by URL, a relative link to a
markdown file opens in the web app as a document by URL; the desktop app hands
it to the browser.

## Syntax highlighting

A fence tagged with one of these languages is tokenised and tinted. A `mermaid`
fence is drawn, as described below. Every other fence renders as uniform
monospace.

| Fence                                   | Read as    |
| --------------------------------------- | ---------- |
| `html`, `htm`                           | HTML       |
| `css`                                   | CSS        |
| `js`, `jsx`, `mjs`, `cjs`, `javascript` | JavaScript |
| `ts`, `tsx`, `typescript`               | TypeScript |

- **HTML** — tag names, attribute names and values, comments, doctypes and
  `&entities;`. The body of `<script>` and `<style>` goes to the JavaScript and
  CSS readers, so an inline stylesheet is highlighted as the stylesheet it is.
- **CSS** — selectors, property names, values, at-rules, the `(min-width: 40em)`
  condition of an at-rule, `!important`, strings and comments. A block opened by
  `@media`, `@supports`, `@layer`, `@container`, `@scope`, `@document` or
  `@keyframes` holds rules; every other block holds declarations.
- **JavaScript and TypeScript** — keywords, including the TypeScript ones,
  literals, numbers, names being called, both comment forms, strings, regex
  literals, and template literals, whose `${…}` is tokenised as the code it is.
  A `/` is read as a regex only where a value cannot stand, and a regex never
  crosses a line, so a division is never mistaken for one.

Seven colours carry the tokens — comment, keyword, string, constant, tag,
attribute and name being called — and each has a light and a dark value.

Like the Gherkin reader, the highlighter is a _reader_: it rejects nothing, its
scans are all bounded, and the tokens always concatenate back into the source,
so a half-written or mis-tagged block still renders as itself.

Each fence has a Copy button. It puts the fence text on the clipboard, as
written, and shows Copied for a moment. A code block has the button in its top
right corner. A Gherkin or Mermaid fence has it above the block, so the copy is
the source and not the layout or the diagram.

## Gherkin

A fenced block tagged `gherkin`, `feature` or `cucumber` is read as a feature
file and laid out instead of being printed as source. Gherkin is meant to read
as prose, so it is set in the body font. The code font is kept for the parts
that stand in for a value, and for the step keywords, which are fixed
vocabulary rather than prose.

| Syntax                                     | Rendered as                                       |
| ------------------------------------------ | ------------------------------------------------- |
| `Feature:`, `Business Need:`, `Ability:`   | A labelled heading                                |
| `Rule:`                                    | A subheading, with its scenarios grouped under it |
| `Scenario:`, `Example:`, `Background:`     | A card                                            |
| `Scenario Outline:`, `Scenario Template:`  | A card                                            |
| `Examples:`, `Scenarios:`                  | A labelled table with a header row                |
| `Given`, `When`, `Then`, `And`, `But`, `*` | A step, monospace keyword in a gutter             |
| `@tag`                                     | A chip above the section it decorates             |
| A `\|` table under a step                  | A data table, with no header row                  |
| `"""` doc strings                          | An indented monospace block                       |
| `# comment`                                | A muted line                                      |
| Anything else                              | Description text, kept as written                 |

Inside a step or a table cell, `<outline parameters>` and `"quoted strings"`
are picked out and coloured, because those are the two things a scenario varies
by. Tags stack: several tag lines above one scenario all belong to it.

Sections close by rank, so a `Scenario:` ends at the next `Scenario:` or `Rule:`
without needing a blank line, and an `Examples:` block belongs to the scenario
above it.

A feature written straight into the document, with no fence, reads as markdown
by default. When a top-level line starts with `Feature:`, `Business Need:` or
`Ability:`, a "Render as gherkin" toggle button (a checklist icon) shows in the tools
row. It lays the
feature out as if it were fenced, from that line to the next column-0 `#`,
fence or rule. The choice holds for the open document only, and resets when
another document opens.

## Mermaid

A fenced block tagged `mermaid` is drawn as a diagram instead of being printed
as source. The drawing is Mermaid itself, running in the page, so every
diagram type that the bundled build can draw is drawn. Colours come from the app
theme. The type size follows the zoom, the font size and the body font.

The Mermaid package is part of the build. It is not loaded from a third-party
server. It loads on the first diagram, so a document without one does not pay
for it. A control on the diagram switches it to the fence text, and back. A
fence Mermaid cannot draw, a draw that takes longer than 8 seconds, and a fence
over 50,000 characters are shown as the monospace block.

## Raw HTML

HTML is not rendered, but its tags are dropped rather than displayed, so an
HTML-wrapped heading in a README reads as its own text instead of showing
`<h1 align="center">` literally. `<br>` becomes a line break, comments are
removed, and a paragraph left holding nothing but whitespace disappears.

## Images

An image gets its own block when it is the only thing in a paragraph. Its alt
text shows until it loads. It scales down to the panel width without ever
growing past its natural size. Relative paths resolve against the folder of the
document being viewed, or against its URL for a document opened by URL.
`/absolute` paths and `http(s):` URLs are used as-is. In the web app an image
in an open folder is read through the folder and shown from a `blob:` URL; the
desktop app shows it through Tauri's asset protocol. The Android app reads it
through the folder grant and shows it from a `blob:` URL.

## The session

The folder and file open at the last quit are reopened at the next launch, with
no dialog. The desktop app stores the folder path. The Android app stores the
folder's tree URI, and Android keeps the grant for it. The web app stores the
folder handle in IndexedDB. The browser can keep the read permission with it,
when the person chose "Allow on every visit". Otherwise the permission must be
given again, and the browser asks only after a click: choose the folder in the
recent folder menu to open it again.

While a folder is read for the first time, the sidebar shows a spinner and a
Cancel button. Cancel stops the read, forgets the folder so the next launch
does not try it again, and shows the folder dialog. A dismissed dialog leaves
no folder open.

The sidebar keeps a menu of the last 10 folders, above Change Folder. The
newest folder is first. A choice in the menu opens that folder again. The menu
shows the folder name, with a check on the open folder. When two folders have
the same name, it also shows the parent folder. A file opened from outside
adds its parent folder, when the app can open that folder again: the desktop
app can, the Android app and a URL cannot. A folder that can no longer be opened stays in the menu until a newer folder takes its place, or
until the person removes it: "Remove from Recent Folders", at the end of the
menu, opens a submenu of the folders, and a choice there removes that folder.
This removes only the menu entry; the folder stays open if it is open. There
is no right-click menu.

The files opened in a folder are kept as a list for that folder alone. Back and
Next in the document header move through the list. Opening a file adds it and
drops the files that were ahead. The list keeps the last 100 opens. The 20
folders opened most recently each keep a list.

Zoom, the font size, the font scheme, the line length and the color scheme are properties of
the reader: they survive switching files and come back on the next launch.
Each file keeps its scroll position. A file opens where it was left, after a
switch, a reload or the next launch. When the content is not yet tall enough,
the view moves down as the content grows. A scroll by the person stops that.
The 10 files scrolled most recently keep a position. A file at the top keeps
none. The color scheme control, labelled Theme, is the last group of the
tools, also when no file is open. The choices are System, Light and Dark. System
follows the system appearance. Light and Dark stay fixed. The colors are the
Material 3 monochrome scheme, in grays only. Links, find hits and code colors
keep their own hues, because a gray link or a gray hit on a gray page is hard
to see.

The scan walks hidden directories — `.claude`, `.github` and `.cursor` are where
a lot of specs live. It walks three directory levels from the folder it starts
at. Clicking a folder in the tree walks that folder again, so a file deeper than
three levels, or added since the last walk of that folder, appears then. Reload
walks the open root again without asking for it; it is the refresh icon
button beside Change Folder…. The tree is not watched. A folder in the tree
opens and closes but is never selected: the selection stays on the open file.
The arrow keys move through the tree, and Return or Space opens the file.

Add new file, under Change Folder… and Reload, asks for a file name in a dialog
that shows the target folder: the folder of the selected file, or the open
folder when no file is selected. OK makes an empty file there, shows it in the
tree and opens it. A name without `.md` or `.mdc` gets `.md`.
Cancel, Escape or a click outside the dialog closes it, and the focus goes
back to Add new file. A bad name shows its reason under the field. The desktop app writes through the file
system. The web app asks the browser for write access on the first new file.

The open file is. The desktop app watches it through the file system. The web
app checks its size and change time each second. When it changes, it is read
again, so a save in another editor shows up without switching away. A session
edit is left alone: the header says the file changed, and the buffer stays.

The editor button has three segments: Preview (preview only), Split (preview
and editor) and Editor (editor only). Their icons are a page, two panes and a
note with a pencil. The app remembers the view for the next launch.
Command-E, or Control-E off the Mac, steps to the next view, and only while
the button is enabled. The editor stays the same textarea between Split and
Editor, so the caret, the selection and the scroll stay.

The editor has a Save icon button to the right of the editor button. It writes the
buffer to the file and clears `edited, not saved`. Command-S, or Control-S
off the Mac, does the same. The desktop app writes
through the file system. The web app asks the browser for write access on the
first save.

Closing the window always asks. When a buffer differs from its file, the
dialog names those files. Close drops any unsaved edits and closes the
window. Cancel, Escape or a click outside keeps the window and the edits.
On the web, the browser shows its own prompt instead.

Undo and Redo sit to the right of Save, as two joined icon buttons. Back and
Next in History look the same. Font is an outlined button with the font name.
Line length, Font size and Zoom each have −, the value and +: pressing the value resets it, and
it is disabled at the default.

Font size sets the body text from 10 px to 36 px in steps of 1 px, and starts at
14 px. Headings, code, Gherkin, diagrams and the source editor change in the
same ratio. The space between blocks does not change. The column keeps its
line length in characters, so it gets wider with the text. Zoom multiplies on
top of the size: it changes text and space. Command-Z or Control-Z undoes;
Shift-Command-Z, Shift-Control-Z or Control-Y redoes. Each file keeps its own
history while the app runs.

The editor and the preview scroll together. When you scroll one, the other
goes to the same fraction of its length.

Drag the handle between the editor and the preview to resize the two panes.
Each pane keeps at least 20% of the width. The arrow keys move the handle in 5%
steps when it has focus. A double click on the handle sets an even split again. The app
remembers the split for the next launch.

Blank space follows the last line. Its height is the view height, minus one
line, the padding under the text, and 300 px. Full scroll leaves that line
300 px below the top of the view. The source editor leaves the same space under
its last line.

## Find

A top app bar goes across the full window, above the sidebar and the
document. From left to right: the menu button, the file name, then two toggle
buttons: Find and replace (search icon) shows or hides the Find and Replace
row, and Toolbar shows or hides the tools row. Both start on, and the app
remembers them for the next launch. Command-F shows a hidden Find row and
focuses the field, or hides the row when it is open. Command-R does the same
for Replace. From the Find field, Command-R moves to Replace and keeps the
row. From the Replace field, Command-F moves to Find and keeps the row.
Command-G shows the row and focuses Replace. Command-S and the
other shortcuts work while the tools are hidden. The tools row under it, in the document
column, holds buttons only, in this order: History, the Gherkin
toggle when it applies, Font, Line length, Font size, Zoom, Theme, and last
the editor button with Save and Undo/Redo. Each group is its own toolbar, and the groups
wrap to a new line when the column is too narrow for them, as on a phone. Paired buttons (Back and Next, Undo and Redo, the − value +
steps) are connected button groups. Font, Line length, Font size, Zoom and
Theme have a small label above their buttons. The other tools have no titles; each one
explains itself in a tooltip on hover or focus.

Find is an outlined text field with a search icon, on a row under the tools. The match count and the
Previous match, Next match and Clear find icon buttons sit inside its right
end.

The menu button (three lines) at the left end of the top app bar opens and
closes the sidebar. It does not move.
Command-B, or Control-B off the Mac, does the same as the button.
The sidebar is a navigation drawer. A hidden sidebar stays in memory, so the
folders opened in the tree are still open when it shows again. In a window
narrower than 960 px the drawer covers the document (under 600 px) or pushes it
aside, with a scrim over the rest. There, a click on the scrim hides the
sidebar and the app remembers that; picking a file or pressing Command-F or
Command-R hides it too, and the app does not remember that. When the window becomes narrow,
the drawer closes by itself, and that is not remembered either.
Drag the end edge of the sidebar to make it wider or narrower, from 200 px to
560 px. The arrow keys move the edge in 16 px steps when it has focus, and
Home and End go to the limits. A double click on the edge sets 280 px again.
The app remembers the width for the next launch.
The field marks hits in the open document. Letter case does not matter.
While the editor shows, alone or beside the preview, Find searches the
markdown source in the editor. The preview is searched only when the editor is
hidden.
A Replace field of the same kind sits beside Find. The Replace one (check
mark) and Replace all (double check mark) icon buttons sit inside its right
end. It always shows. It is enabled only while the editor shows, because it
changes the source. Command-G, or Control-G off the Mac,
focuses the Replace field instead of the browser find-next. Command-R, or
Control-R off the Mac, shows or hides the Find row and focuses Replace
instead of reloading the page. From the Find field it moves to Replace and
keeps the row. From the Replace field, Command-F moves to Find and keeps the
row. If the editor is hidden, Command-G and Command-R open the editor
beside the preview first. Replace one changes the
current hit and moves to the next one. Return in the Replace field does the
same. Replace all changes every hit in the source. Command-Return, or
Control-Return off the Mac, in the Replace field does the same. Each replace
is one Undo step.
Command-F, or Control-F off the Mac, shows or hides the Find row instead of
the browser's own find. When it shows the row, it focuses the field. From
the Replace field it moves to Find and keeps the row.
Previous and Next move through the hits, and the view scrolls to the current
hit. Return in the field does the same as Next and keeps the focus. Up and Down in the field do
the same as Previous and Next. A different file clears the field. The field
is not kept after you quit.

## Where it runs

### Web app

The web app is a static page. It has no server: a folder is read in the
browser, and its files do not leave the computer.

It reads folders through the File System Access API. Only Chromium browsers,
such as Chrome and Edge, have it. In any other browser the page says that the
browser is not compatible. That page still has a field for the URL of one
markdown document.

A document can be opened by URL in every browser. The page puts the URL in the
address bar as `?src=<url>`, so the link opens the same document for someone
else. The sidebar then shows that document alone, under the name of its
folder. Its relative images resolve against its URL. The server of the document
must allow cross-origin reads; `raw.githubusercontent.com` does. Opening a
folder removes the `src` from the address bar.

A folder has no disk path in a browser, so its path is `/<folder name>`. A
second folder with the same name gets `/<folder name> (2)`.

### Desktop app

The desktop app is the same viewer in a Tauri window, on macOS, Windows and
Linux. It reads any folder the person picks; it is not sandboxed. It is
registered for `.md`, `.markdown` and `.mdc`. A file opened from Finder, or
passed as the first argument on Windows and Linux, is shown alone, under the
name of its parent folder. A file opened while the app runs gets a new window,
titled with the file name. The other files in the folder stay unread. The app
does not store that file as the last folder. A different app stays the default
when a person has already chosen one.

### Android app

The Android app is the same Tauri app, built as an APK to install by hand. It
reads only the folder that the person grants in the system folder picker, so a
folder from any document provider works, cloud providers too. Android keeps the
grant, so the last folder opens again at launch. As in the web app, the path
of a folder is `/<folder name>`, and a second folder with the same name gets
`/<folder name> (2)`. Save and Add new file write through the grant. The open
file is checked for a change each second. The app draws under the status bar,
the navigation bar and a camera cutout, and the plugin tells the page how much
of each edge they cover. The viewer keeps its content inside those edges, and
above the keyboard.

The Android app is in the "Open with" list for `text/markdown`,
`text/x-markdown` and `text/plain` files, and in the Share sheet for any
`text/*` file or shared text. A person can make it the default for those
types: Android asks "Just once" or "Always". The app reads the file at once,
because Android gives only a short grant. The file is shown alone at
`/<file name>`, read-only. A second file with a name in use gets
`/<name> (2).md`. Shared text without a file is shown under its subject, or as
"Shared text". A file shared while the app runs replaces the shown file. A
shared file over 16 MB is not read.

## Performance

Parsing the React Native `README.md` (6.5 KB) takes about 1 ms. Highlighting
the React Native `Markdown.tsx` (17 KB of TSX) takes about 0.9 ms. Both are
fuzzed against randomized input — markdown markers for the parser, punctuation
for the highlighter — to confirm they always terminate.
