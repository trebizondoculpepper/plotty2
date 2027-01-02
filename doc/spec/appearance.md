# Appearance

The skins, and the palettes of colours that writers can choose from.

## Skins

A **skin** is what the app looks like. The author chooses one in [System settings](page-frame.md#system-settings), and can change it at any time. A skin isn't a theme: in this app a theme belongs to a story, and is a kind of [tag](story-model.md#tags), like an emotion or a character.

The app starts in Paper. The others are listed below it by name, and last "System", which takes Paper or Neon as the device is light or dark. The first dialog offers these [three](page-frame.md#the-welcome). Each has its own part under [Each skin](#each-skin).

**A skin is a style sheet, and nothing else.** Changing the skin changes the style sheet under the app, and the app itself stays the same. The style sheet holds everything that belongs to the skin: its colours for each part in the tables below, its fonts, sizes and shapes, how it arranges things, and its effects. So adding a skin means adding a style sheet. It changes no view, and no view asks which skin is on.

### Paper and Neon

**Paper** is light and calm: warm greys, white pages, ruled paper for writing, and a yellow notepad for the Jotter. **Neon** is dark, with glowing lines in bright colours, like signs and old screens.

### What a skin may change

Skins can be radically different. Besides colours and effects, a skin can have its own fonts, sizes, borders and shapes, and things may stand in other places, as far as a style sheet can do that.

- **Every feature works in every skin.** Nothing is missing, out of reach or harder to read, and the words on the screen are the same.
- **Quiet text can be read** on the page and on cards, at 4.5:1 or more, since [what fades](common-rules.md#how-things-fade) is written in it.
- **What the app does never depends on the skin.** Only the way it is drawn does.
- **Paper and Neon** share their fonts, sizes and layout, and differ in colours and effects. The sizes and places in this specification are theirs.

The choice is remembered on this device. It never changes the story: colours are saved as they were chosen, whichever skin is on.

### What a skin takes hold of

Class names change with every build, so a skin doesn't use them. It uses the names of colours that `paper.css` lists, roles and tags, and these marks in the page:

| Mark                                            | What it is on                                                                                                                        |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `data-part="top"`, `"bar"`                      | The bar at the top, and each row of controls below it                                                                                |
| `data-part="caption"`, `"content"`, `"buttons"` | The bar of a shared window or the title of a dialog, what is in it, and its buttons                                                  |
| `data-part="column"`, `"heading"`, `"card"`     | A chapter in Scenes, its title, and a scene                                                                                          |
| `data-part="wheel"`                             | The drawing of a wheel. `--wheel-hub` and `--wheel-rim` are the radius of its hub and of its outermost circle, as a part of its half |
| `data-part="preview"`, `"menu"`                 | The details of a scene beside the wheel, and a menu                                                                                  |
| `data-part="drawing"`                           | The board of Ideas, the lines of Encounters and the graph of Intensity                                                               |
| `data-part="paper"`, `"panel"`, `"writing"`     | The whole story in Text, a panel beside or among other things, and a page for writing                                                |
| `data-part="precis"`                            | A précis, to read or to write                                                                                                        |
| `data-window`                                   | A shared window, by its name                                                                                                         |
| `data-paint`, `data-idea-type`, `data-tag-line` | What has the colour of a scene or chapter, of an idea, or of a tag                                                                   |

`--pill` says how round the chip of a tag is, in a skin whose buttons are square or nearly so. Without it a chip has round ends.

A skin may draw behind these, and never over them. What it draws takes no clicks and has no name for a screen reader. It isn't behind words, unless the words stay as easy to read.

### Main colours

| Part                              | Paper                                                  | Neon                                                      |
| --------------------------------- | ------------------------------------------------------ | --------------------------------------------------------- |
| Page                              | `#fdfdfc`                                              | `#02030a`                                                 |
| Windows and cards                 | `#ffffff`                                              | `#06080f`                                                 |
| Text                              | `#222222`                                              | `#cfffff`                                                 |
| Quiet text                        | `#707070`                                              | `#63bacb`                                                 |
| Lines                             | `#dddddd`                                              | `#161f3a`, or `#1f3a55` where they matter                 |
| Top bar                           | `#bdb9b0`                                              | `#02030a`                                                 |
| View tabs                         | `#c4d3b3` with `#44593a`; the open one `#f0f5e9`       | `#02030a` with `#4aa8b8`; the open one `#00e5ff`, glowing |
| Chapter tabs                      | `#c9dcf5` with `#2a4a7a`; chosen ones white            | `#02030a` with `#9be9f5`; chosen ones have `#ffe600`      |
| Selection and focus               | `#378add`                                              | `#00e5ff`                                                 |
| Danger                            | `#e24b4a`, and `#c93231` as text                       | `#f83534`                                                 |
| Page for writing                  | White, blue rules `#d3e3f5`, red margin line `#e9a0a0` | `#03060e`, rules `#1a4163`, margin line `#ff2bd6`         |
| Précis                            | `#fdfcf6` with `#2b2b28`                               | `#050a14` with `#cfffff`                                  |
| Jotter                            | `#fff9c9` with `#3b3200`                               | `#020804` with `#7fff9a`, like a green screen             |
| Stamps window                     | `#f6ecd0` with `#b3292e`, like a sheet of postage      | `#0b1822` with `#cfffff`                                  |
| Highlight of a note, and selected | `#fff1b8`, `#ffd966`                                   | `#4a3c00`, `#806700`                                      |

The bright colours of Neon are cyan `#00e5ff`, pink `#ff2bd6`, green `#39ff14`, yellow `#ffe600`, orange `#ff8a00` and red `#ff4a1a`. Colours not listed may be chosen to fit.

### Story colours in Neon

The colours of scenes, chapters and ideas are pale and made for paper. In Neon, show each as a dark colour of the same hue with a bright outline of that hue, and light text on it. The small squares that one clicks to choose a colour show the real one. Coloured text stays readable: shift its lightness, keep its hue. A highlight stays as pale as it was chosen, and the words on it are dark. A dot for the colour of a scene, or the square of a chapter, has the bright colour of the outline. Tags keep their colours.

## Each skin

Paper and Neon are above. Each of the others has a style sheet with its name in `src/theme/skins/`, and four pictures of the same story in `doc/skins/`.

### Windows NT 4

A workstation of the middle nineties. The whole page is one silver window (`#c0c0c0`) on a teal desktop (`#008080`), which goes on a phone. Corners are square. Buttons have a two-tone bevel and sink in while they are pressed. Fields, the wheel, the board and the story are white and sunken. The views are the tabs of a property sheet. Windows and dialogs have a navy caption (`#000080`) with white words. In the Scene Inspector, the colour of the scene is a line below the caption. What has the focus shows dots inside, and the usual ring around it.

Pictures: [Wheel](../skins/windows-nt-4/wheel.webp), [Scenes](../skins/windows-nt-4/scenes.webp), [the Scene Inspector](../skins/windows-nt-4/edit-scene.webp), [on a phone](../skins/windows-nt-4/narrow.webp).

### Aqua

A polished desktop of the early two-thousands. The page is porcelain (`#f8fafc`), and what one writes on is white. The bars have fine stripes and brushed silver. Buttons are round drops of glass with a tight reflection at the top and a darker lower edge, and the open tab is blue glass. Windows have a silver caption, or the colour of their scene. The wheel lies in a satin bezel, and its hub has a polished blue edge. Nothing pulses.

Pictures: [Wheel](../skins/aqua/wheel.webp), [Scenes](../skins/aqua/scenes.webp), [the Scene Inspector](../skins/aqua/edit-scene.webp), [on a phone](../skins/aqua/narrow.webp).

### Parchment

A handwritten folio, from before there was movable type. Warm vellum (`#f5e8c8`), brown ink (`#302318`), red for headings and what is chosen (`#862f27`), blue for the focus (`#244878`), and muted gold (`#a87a28`) where nothing is written. Everything is set in a book serif, and only the name of the app and the chapters in Text are written with a flourish. Panels have fine double rules, and the open tab has two gold corners. The wheel is a compass rose, with fine circles around it, a gold edge to its hub and a small star in the middle. What one writes on is plain.

Pictures: [Wheel](../skins/parchment/wheel.webp), [Scenes](../skins/parchment/scenes.webp), [the Scene Inspector](../skins/parchment/edit-scene.webp), [on a phone](../skins/parchment/narrow.webp).

### Frutiger Aero

A sunlit workspace with sky, water and greenery. A pale blue sky (`#9fdcf7` to `#e9fbff`) stands behind the page, and green hills roll behind the bottom of the window. Every view stands on a nearly opaque pale layer in front of them, and what one writes on is white. Buttons and captions are glass, with a bright upper half. The open tab is green and has the shape of a leaf. The wheel has a pool of water around its hub, and a rim of water and grass. Nothing moves, and there is no blur.

Pictures: [Wheel](../skins/frutiger-aero/wheel.webp), [Scenes](../skins/frutiger-aero/scenes.webp), [the Scene Inspector](../skins/frutiger-aero/edit-scene.webp), [on a phone](../skins/frutiger-aero/narrow.webp).

### GeoCities

A personal home page from the early web, made by hand. The page is midnight blue (`#090d30`) with pale words (`#fff8dc`), cyan, lemon and pink. A sparse field of pixel stars shows in the margins on a wide screen. Borders are chunky and ridged, a bright rule stands below the controls, headings are in a bold serif and small captions in a typewriter font. Only names of tags and what is chosen are underlined. Pages for writing, summaries and the whole story in Text are dark on a plain light page. The wheel has an orbit of cyan and pink pixels, and the open tab a small star. Nothing blinks.

Pictures: [Wheel](../skins/geocities/wheel.webp), [Scenes](../skins/geocities/scenes.webp), [the Scene Inspector](../skins/geocities/edit-scene.webp), [on a phone](../skins/geocities/narrow.webp).

### Regency

A letter on a private writing desk, about 1815. The page lies on dark walnut, which shows as a narrow edge and goes on a phone. Sheets are ivory (`#fdfaf1`) with soft shadows, and the ink is midnight blue (`#1c2747`). What is open has a little sage, and the open tab has two small sprigs. Everything is set in a graceful serif with hairline borders. The Jotter is a slip of another paper. Details beside the wheel have a folded edge. The hub has a small oval seal of burgundy wax. What one writes on has no ornament.

Pictures: [Wheel](../skins/regency/wheel.webp), [Scenes](../skins/regency/scenes.webp), [the Scene Inspector](../skins/regency/edit-scene.webp), [on a phone](../skins/regency/narrow.webp).

### Penny Dreadful

A horror story in weekly parts, found on a gaslit newsstand of the 1880s. Yellowed newsprint (`#e9dcb8`), dense black (`#15110c`) and blood red (`#7e1717`). Headlines are bold and condensed. Scenes are instalments with a heavy rule above, and chapters in Text have a line of thorns below their name. Engraved hatching runs down both edges of the page. The hub holds the tracery of a rose window, between a thick and a thin ring, and the rim repeats it in black and red. None of it lies behind prose.

Pictures: [Wheel](../skins/penny-dreadful/wheel.webp), [Scenes](../skins/penny-dreadful/scenes.webp), [the Scene Inspector](../skins/penny-dreadful/edit-scene.webp), [on a phone](../skins/penny-dreadful/narrow.webp).

### Gutenberg

A decorated book from the first printing presses, about 1455. Rag paper (`#f1ead8`), near-black ink (`#1a1613`) and red marks (`#a02418`). Everything is set in a book serif with wide margins, and only the name of the app and the names of chapters in Text use black letters. Panels have double hairlines, scenes have fine black rules, and the open tab begins with a red `¶`. The wheel is a woodcut, with hatching between two black lines.

Pictures: [Wheel](../skins/gutenberg/wheel.webp), [Scenes](../skins/gutenberg/scenes.webp), [the Scene Inspector](../skins/gutenberg/edit-scene.webp), [on a phone](../skins/gutenberg/narrow.webp).

### Art Deco

A railway poster from Paris, between the Belle Époque and the twenties. Ivory paper (`#f6efdd`), petrol green (`#0f4a4f`), charcoal letters and antique brass (`#a9873f`). Tabs and the name of the app are in geometric capitals. Panels have paired rules, titles of dialogs have stepped corners, and the story in Text has the curved ironwork of the Métro in its upper corners. The wheel is a station clock with a mark every six degrees and a symmetrical fan in its hub. What one writes on is plain.

Pictures: [Wheel](../skins/art-deco/wheel.webp), [Scenes](../skins/art-deco/scenes.webp), [the Scene Inspector](../skins/art-deco/edit-scene.webp), [on a phone](../skins/art-deco/narrow.webp).

### Typewriter

A portable typewriter from Italy, about 1955. The bars are muted seafoam (`#b4cfc4`), and buttons are ivory keys with charcoal letters that go down a little when pressed. Everything is written in the letters of a typewriter, on off-white paper with much room between the lines. The only strong colour is the red of the ribbon (`#b5301f`), on the open tab. The wheel keeps its plain shape.

Pictures: [Wheel](../skins/typewriter/wheel.webp), [Scenes](../skins/typewriter/scenes.webp), [the Scene Inspector](../skins/typewriter/edit-scene.webp), [on a phone](../skins/typewriter/narrow.webp).

### Swiss International

Graphic design from the Switzerland of the 1950s. White, black and vermilion (`#d42a16`), and nothing else but the author’s own colours. One family of letters without serifs, bold for headings, and everything starts at the left, the names of chapters in Text too. Buttons are flat rectangles. Columns and pages hang from a thick black line, and black lines divide the scenes of the wheel. What is open or chosen stands on a red line.

Pictures: [Wheel](../skins/swiss-international/wheel.webp), [Scenes](../skins/swiss-international/scenes.webp), [the Scene Inspector](../skins/swiss-international/edit-scene.webp), [on a phone](../skins/swiss-international/narrow.webp).

### Penguin

A paperback of the early 1960s. Warm cream (`#f8f1df`), bands of burnt orange (`#ea7a2e`) and black letters without serifs. The bands are the bar at the top, the headings of columns and dialogs, and the top of the page in Text. A scene with a colour keeps it, below a narrow band. A chapter with a colour has it over its whole heading, which is as high and as square as those beside it, with the same dark line below. The wheel has an orange ring around the hub and at the rim. There is no emblem of any publisher.

Pictures: [Wheel](../skins/penguin/wheel.webp), [Scenes](../skins/penguin/scenes.webp), [the Scene Inspector](../skins/penguin/edit-scene.webp), [on a phone](../skins/penguin/narrow.webp).

### Psychedelic

A concert of about 1968, with coloured oil projected behind the band. Deep indigo (`#1b1040`) with violet, hot pink, electric orange and turquoise. Shapes are round with bright outlines, and headings are chunky. Pools of coloured light lie still at both edges of the window, and the same colours run along the bar and around the wheel. One writes with dark ink on warm ivory (`#fff8e8`), and Text is a page of the same ivory.

Pictures: [Wheel](../skins/psychedelic/wheel.webp), [Scenes](../skins/psychedelic/scenes.webp), [the Scene Inspector](../skins/psychedelic/edit-scene.webp), [on a phone](../skins/psychedelic/narrow.webp).

### Green Screen

A video terminal of about 1980. Luminous green (`#5dfc8a`) on a screen that is nearly black (`#040a05`), letters of one width and thin square borders. What is open or pressed is shown the other way round, dark on green, and the focus is a separate, paler outline. Headings glow a little, prose never. Nothing blinks or flickers, and there are no scan lines. The author’s own colours stay.

Pictures: [Wheel](../skins/green-screen/wheel.webp), [Scenes](../skins/green-screen/scenes.webp), [the Scene Inspector](../skins/green-screen/edit-scene.webp), [on a phone](../skins/green-screen/narrow.webp).

### Teletext

The pages that British televisions showed between programmes. Black, with the tabs as strips of red, green, yellow and blue in turn, and black words on them. The open tab is white with a thick line below its name, and the focus is a separate pink outline. Letters are of one width. Headings are yellow on blue or yellow on black, and smaller ones cyan. A row of coarse blocks runs below the bar, and blocks of the four colours go around the wheel. Nothing flashes, and there are no page numbers or emblems.

Pictures: [Wheel](../skins/teletext/wheel.webp), [Scenes](../skins/teletext/scenes.webp), [the Scene Inspector](../skins/teletext/edit-scene.webp), [on a phone](../skins/teletext/narrow.webp).

### Macintosh

A small computer of 1984 that could show only black and white. Grey is made of dots, and lies only beside the page, around the wheel and behind an open dialog. Title bars have stripes along both edges and none behind the name. Buttons are rounded, windows have a hard shadow, and what is open or pressed is white on black. Scenes and cards without a colour are white. The author’s own colours stay as they are.

Pictures: [Wheel](../skins/macintosh/wheel.webp), [Scenes](../skins/macintosh/scenes.webp), [the Scene Inspector](../skins/macintosh/edit-scene.webp), [on a phone](../skins/macintosh/narrow.webp).

### Amiga Workbench

The desktop of a home computer of 1985. Cobalt (`#0050a8`) with white letters, sharp white frames and orange (`#ff8a00`) for what is open. Headings of chapters are white with a dashed orange line, and a chapter with a colour keeps it. The open tab has a second, offset line. The wheel has an orange ring around the hub and pixels of orange and white at the rim. One writes with dark ink on a light page.

Pictures: [Wheel](../skins/amiga-workbench/wheel.webp), [Scenes](../skins/amiga-workbench/scenes.webp), [the Scene Inspector](../skins/amiga-workbench/edit-scene.webp), [on a phone](../skins/amiga-workbench/narrow.webp).

### Turbo Pascal

A programming environment on a screen of 80 columns. Deep blue (`#0000a0`), white letters of one width, a bar of dark cyan and double lines of bright cyan. Spaces at the sides follow the width of a letter. What is chosen is a block of cyan, and the focus is a yellow outline. A keyboard shortcut is yellow where one is shown. The width isn’t fixed, words wrap, and nothing blinks.

Pictures: [Wheel](../skins/turbo-pascal/wheel.webp), [Scenes](../skins/turbo-pascal/scenes.webp), [the Scene Inspector](../skins/turbo-pascal/edit-scene.webp), [on a phone](../skins/turbo-pascal/narrow.webp).

### Mission Control

The consoles of about 1969. Off-white enamel (`#dfe0d8`), dark grey panels (`#3a4247`) and orange (`#f58220`) for what is on. Headings are narrow and tightly set, and every panel has a strip that says what it is for, with an orange edge. Fields are a little recessed. The wheel sits in the round frame of an instrument with four orange marks. There are no gauges or lights that mean nothing.

Pictures: [Wheel](../skins/mission-control/wheel.webp), [Scenes](../skins/mission-control/scenes.webp), [the Scene Inspector](../skins/mission-control/edit-scene.webp), [on a phone](../skins/mission-control/narrow.webp).

### Noir

A black-and-white film of the 1940s. Only black, white and greys without a tint. Slanting shadows of a blind fall in the narrow margins and never on the page. Captions are black on white in the letters of a typewriter, and windows throw a hard shadow. One writes in black on a white page. The author’s own colours and the colours one can choose stay as they are.

Pictures: [Wheel](../skins/noir/wheel.webp), [Scenes](../skins/noir/scenes.webp), [the Scene Inspector](../skins/noir/edit-scene.webp), [on a phone](../skins/noir/narrow.webp).

### Blueprint

An architect’s drawing. White letters and pale cyan lines on Prussian blue (`#0c3158`), with a faint grid of 20 pixels behind what is empty. Panels have a second fine line around them, and scene cards a double line at the foot, like the title block of a drawing. Fine circles of a pair of compasses go around the hub and the wheel. There are no measurements that could be taken for part of the story.

Pictures: [Wheel](../skins/blueprint/wheel.webp), [Scenes](../skins/blueprint/scenes.webp), [the Scene Inspector](../skins/blueprint/edit-scene.webp), [on a phone](../skins/blueprint/narrow.webp).

### Dark Academia

The library of an old university. Dark green (`#1b2a22`), oxblood (`#54231f`), dark wood beside the page and antique brass (`#d2ad5a`) for lines and for what is open. Everything is set in a book serif. Headings of chapters look like the back of a book lying down, with two gilded lines. The hub is framed like the seal of a library, and a scene’s preview is a card from the catalogue. One writes with dark ink on a cream page.

Pictures: [Wheel](../skins/dark-academia/wheel.webp), [Scenes](../skins/dark-academia/scenes.webp), [the Scene Inspector](../skins/dark-academia/edit-scene.webp), [on a phone](../skins/dark-academia/narrow.webp).

### Synthwave

The future as the 1980s drew it. Deep violet (`#1a0b2e`), coral, and cyan for what one can act on. A sunset in bands runs below the bar and around the wheel. Headings slant. Windows have two bright edges, pink and cyan, and a scene with a colour keeps its own instead of the pink. A floor of lines lies at the outer edges and doesn’t move. Prose is plain and sharp.

Pictures: [Wheel](../skins/synthwave/wheel.webp), [Scenes](../skins/synthwave/scenes.webp), [the Scene Inspector](../skins/synthwave/edit-scene.webp), [on a phone](../skins/synthwave/narrow.webp).

### LCARS-inspired

A console from the future as television imagined it. Black, with muted apricot (`#f0b27a`), lavender (`#c9b6f2`) and pale blue (`#9cc4ea`). The bar is held by a rail with one large round corner, tabs have one round end, and buttons are pills. Panels are round at one corner only. Open curves of different lengths go around the wheel. The shapes are Plotty’s own, with no emblem, no numbers without a meaning and no buttons that do nothing.

Pictures: [Wheel](../skins/lcars-inspired/wheel.webp), [Scenes](../skins/lcars-inspired/scenes.webp), [the Scene Inspector](../skins/lcars-inspired/edit-scene.webp), [on a phone](../skins/lcars-inspired/narrow.webp).

### Risograph

A small press that prints with two inks. Deep indigo (`#25256b`) and bright coral (`#ff6f61`) on rough cream paper. The coral outline of scene cards, windows and the bar lies a little beside the indigo one, as when a sheet has slipped. Coarse dots of both inks fill the narrow margins and the rim of the wheel. Words, controls and the focus are never displaced.

Pictures: [Wheel](../skins/risograph/wheel.webp), [Scenes](../skins/risograph/scenes.webp), [the Scene Inspector](../skins/risograph/edit-scene.webp), [on a phone](../skins/risograph/narrow.webp).

## Pointers

Each skin has a mouse pointer of its own, 32 pixels square. It takes the place of the ordinary arrow only. Whatever has a pointer that says what it does, such as a button, a field, an edge or a card that can be dragged, keeps the one of the computer.

| Skin                | Pointer                                              |
| ------------------- | ---------------------------------------------------- |
| Aqua                | A dark, polished arrow with a light rim              |
| Amiga Workbench     | A chunky orange arrow of pixels                      |
| Art Deco            | A stepped spearhead of brass                         |
| Blueprint           | A pair of compasses, with the point of one leg       |
| Dark Academia       | The nib of a fountain pen                            |
| Frutiger Aero       | An arrow of blue glass                               |
| GeoCities           | A pointing hand of pixels                            |
| Green Screen        | A green wedge of pixels                              |
| Gutenberg           | The pointing hand of a printer                       |
| LCARS-inspired      | Two arcs that close in on a dot, which clicks        |
| Macintosh           | A small black arrow of pixels with a white rim       |
| Mission Control     | The needle of an instrument                          |
| Neon                | An arrow with a glowing outline                      |
| Noir                | A dark shape in a wedge of light                     |
| Paper               | A sharpened pencil                                   |
| Parchment           | A quill, with the end of its nib                     |
| Penguin             | The folded corner of an orange page                  |
| Penny Dreadful      | The head of a raven, with the end of its beak        |
| Psychedelic         | A drop of liquid in two colours                      |
| Regency             | A steel nib in a thin holder                         |
| Risograph           | An arrow of two inks, one a little beside the other  |
| Swiss International | A black wedge with a red dot                         |
| Synthwave           | A triangle of bright lines                           |
| Teletext            | A stepped triangle of coloured blocks                |
| Turbo Pascal        | A stepped cyan arrow                                 |
| Typewriter          | The arm of a typewriter, with the corner of its type |
| Windows NT 4        | A white arrow of pixels with a dark outline          |

- A skin draws its pointer in its style sheet, as `--pointer`: a small SVG, the point in it that clicks, and `auto` for a browser that can't draw it. The point is at the tip that one would expect, and something is drawn there. Nothing is fetched, follows the pointer or moves.
- A skin without `--pointer` has the arrow of the computer.
- **"Themed pointers"** in [System settings](page-frame.md#system-settings) turns all of them off. They start on. The choice is remembered on this device, for every skin.
- They are off when the computer has its own high-contrast colours. A person may have chosen a pointer there that they can see.

## Fonts

These are the fonts of Paper and Neon. Other skins name theirs in their style sheets. The page uses the system's own sans-serif font. Titles and labels in the Scene Inspector use a typewriter font, such as Courier New. The Stamps window uses a serif, such as Georgia. No font is loaded from elsewhere: each device uses the ones it has.

## Palettes

### Quarters

The colours that placed scenes start with. They have no meaning, and the author can change any of them. Which scene gets which is in [Story model](story-model.md#quarters).

| Quarter | Fill      | Border    |
| ------- | --------- | --------- |
| 1       | `#e6f0dc` | `#a9cf8e` |
| 2       | `#f6e0ee` | `#d99bc4` |
| 3       | `#eadfce` | `#c4a77d` |
| 4       | `#dbeef2` | `#8fc3cf` |

An unplaced scene is `#f0eeec` with the border `#c9c4bd`. A scene with a colour of its own has a border 30% darker: each of red, green and blue times 0.7. A colour in a file that is darker than the palette is shown with a lightness of 77%, so that its title can be read, and is saved as it was.

### Labels

The 32 colours that scenes, chapters, ideas and tags can have. They have the same names and values everywhere and in every skin. A story saves the values, so neither changes later.

| Row | Names                                               | Saturation | Lightness             |
| --- | --------------------------------------------------- | ---------- | --------------------- |
| 1   | "Pale red", "Pale orange" and so on, "Pale grey"    | 72%        | 93%                   |
| 2   | "Red", "Orange" and so on, "Grey"                   | 72%        | 85%, and 81% for grey |
| 3   | "Deep red", "Deep orange" and so on, without a grey | 72%        | 77%                   |

The columns are Red, Orange, Yellow, Lime, Green, Teal, Blue, Violet, Purple and Pink, with the hues 0, 22, 42, 65, 120, 165, 215, 255, 285 and 325, and Grey. **Why so light:** a title in black can be read on each, so a label looks the same on a scene as on a tag.

There is no field for any other colour. A colour from an older file that isn't a label stays until the author chooses another.

### Text

Default `#333333`, Red `#b3261e`, Orange `#c2570c`, Green `#2e7d32`, Teal `#00796b`, Blue `#1565c0`, Purple `#6a1b9a`, Grey `#8a8a8a`.

Below these is a table with the hues 0, 22, 42, 65, 120, 165, 195, 215, 255, 285 and 325, with saturation 68% and lightness 28, 38, 48, 58 and 68%, and greys of 10, 28, 45, 62 and 78%. "Default" takes the colour off.

### Highlights

A table with the same hues, with saturation 92% and lightness 90, 83 and 76%, and greys of 94, 86 and 78%.

### Tags

A tag has the colour of its [type](story-model.md#types-of-tags), which is one of the [labels](#labels) in the middle row: Green for Location, Blue for Character, Orange for Thing, Yellow for MacGuffin, Teal for Scenario, Lime for Premise, Violet for Detail, Purple for Theme, Pink for Emotion, Red for Event and Grey for Unknown. All of the middle row are taken then, so Narrative Relationship has Deep blue, from the row below, and Utility has Pale grey, from the row above. The author can give it any other label.

Tags of one type look alike until then. In [Intensity](intensity.md), which shows one type at a time, a colour of its own tells a line from the others at a glance. The names beside the lines do so in any case.

Where a tag is drawn as a line or a dot in Wheel, Encounters and Intensity, a colour that is too close to the page takes another shade of the same hue, so that it can be seen with a contrast of at least 3 to 1. The shade is darker on a light skin, and lighter on a dark one.

### Stamps

| Stamp    | Sign | Ink       | Paper     |
| -------- | ---- | --------- | --------- |
| Question | ?    | `#185fa5` | `#dbeaf7` |
| Fix      | !    | `#a32d2d` | `#fbe3e3` |
| Keep     | ✓    | `#3b6d11` | `#e3f0d3` |
| Star     | ★    | `#854f0b` | `#fbebc9` |
| Rewrite  | ↻    | `#72243e` | `#f9dce6` |
| Text     | Aa   | `#444441` | `#eceae3` |

**On a scene a stamp looks like a sticker that was cut out.** Its round body has a white edge close around it, and around that a fine grey line, `#6b6b6b`, so that it stands out from a pale scene too. This is the same in every skin, and on the wheels as on cards and in lists. The edge takes no room of its own: stamps stand where they would without it, and don't cover each other or a grip. It fades with its scene, and with forced colours the system's own take its place. On the sheet of the [Stamps window](shared-windows.md#stamps) they have no such edge, since they aren't on anything yet.

The six have these colours until the author gives the tag one of its own. Any other stamp has [the colour of its tag](#tags), with black or white ink, whichever is easier to read on it.

### Ideas

An idea has the [colour of its type](story-model.md#types-of-tags), the same as a tag of that type, until the author gives it one of its own. Each skin makes the card, its edge and its text from that colour in the same way as from one that the author chose, so that the words can be read on it. No skin has colours for ideas only.

The four inks for sketches, by number:

| Ink | Paper     | Neon      |
| --- | --------- | --------- |
| 0   | `#222222` | `#cfffff` |
| 1   | `#aa3333` | `#ff2bd6` |
| 2   | `#23406e` | `#00e5ff` |
| 3   | `#2d4f27` | `#39ff14` |

## Checks

- Every check in this specification passes in every skin, apart from exact sizes and places.
- Measure any control in Paper and in Neon: its place and size are the same.
- Adding a skin with other colours, a larger font and thicker borders needs a new style sheet, and no change to any view.
- With "Themed pointers" off, the pointer of the computer shows in every skin, also after a reload.
- A story saved in one skin is the same file as in any other.
- A tag has the same colour in Wheel, Threads and Intensity.
