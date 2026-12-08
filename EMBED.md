# Embed a Convert2Tulu keyboard

Two keyboards. Pick one.

| | Baravu | Tulu Unicode |
|---|---|---|
| Page | https://convert2tulu.com/tulukeyboard | https://convert2tulu.com/tulukeyboard-unicode |
| What the visitor sees | Tulu script, drawn with a Baravu font | Tulu script, drawn with Mallige Unicode |
| What Copy produces | Baravu ASCII. It looks like Tulu only in a Baravu font. | Real Tulu-Tigalari Unicode (U+11380–U+113FF) |
| Open e `oA`, long open e `OA`, short u `XAuAX` | Yes (orange-dot keys) | No. Unicode 18 has no code point for these three. |

Use an iframe unless you have a reason to use the script tag. The iframe is the drop-in: the host page does not host a font.

Live demos, kept out of the sitemap: [iframe example](https://convert2tulu.com/embed-example-iframe) and [script example](https://convert2tulu.com/embed-example-script).

## Option 1 - Iframe

The snippet below is the **Baravu keyboard**. For the Tulu Unicode Keyboard, change the address to `https://convert2tulu.com/tulukeyboard-unicode?embed=1&theme=light`. For the Poster Maker, use `https://convert2tulu.com/poster?embed=1&theme=light`.

`embed=1` still hides the site header. Greeting links add their own query (`v`, `t`, and the fields in [docs/poster-share.md](docs/poster-share.md)) and do not replace `embed`, `theme`, or `accent`. `https://convert2tulu.com/poster?embed=1&theme=light&preset=portrait` is unchanged. `template=newyear` opens the New Year greeting inside the frame.

Light page (white or pale background, the usual case):

```html
<iframe
  src="https://convert2tulu.com/tulukeyboard?embed=1&theme=light"
  title="Tulu keyboard"
  allow="clipboard-write"
  style="width: 100%; height: 1000px; border: 0;"></iframe>
```

Tulu Unicode Keyboard, same size:

```html
<iframe
  src="https://convert2tulu.com/tulukeyboard-unicode?embed=1&theme=light"
  title="Tulu Unicode Keyboard"
  allow="clipboard-write"
  style="width: 100%; height: 1000px; border: 0;"></iframe>
```

Remove `&theme=light` for the dark theme used on convert2tulu.com.

`embed=1` hides the site header, footer, and title. The frame keeps the text box, the keys, and the same action buttons as the full keyboard: Copy Text, Download Image, Copy as Image, Debug, and Styling. Add `actions=hide` to the query to leave those buttons out.

`allow="clipboard-write"` lets Copy as Image use the clipboard from a cross-origin frame. Copy Text still tries `document.execCommand('copy')` when the clipboard API is blocked. If Copy as Image cannot write the clipboard, it downloads `tulu-text.png` instead.

`width: 100%` fills the column it sits in. A page such as GlobalTuluva’s transliteration tool (a padded white card inside a `max-w-7xl` column, on a light background) can drop the iframe inside that card. Do not set a fixed pixel width. `height: 1000px` fits the text box, the key-label row, every key row, and the action buttons under the keyboard. Do not shrink it below 980px or the Styling button sits under the edge of the frame on a phone. The wide key layout stays one row of ten keys on a phone. The action buttons wrap, the same way they do on the full keyboard page.

Optional query:

| Query | Values | Effect |
|---|---|---|
| `embed` | `1` | Chrome-free keyboard. Required for the embed layout. |
| `theme` | `light` or `dark` | `light` is the light theme. `dark`, or leaving `theme` out, is the dark theme. There is no system or auto value. |
| `labels` | `tulu`, `kannada`, `iast` | Script printed on the keys. Output does not change. |
| `actions` | `hide` | Leaves out Copy Text, Download Image, Copy as Image, Debug, and Styling. Leaving it out shows those buttons. |

### Read the text with postMessage

The iframe posts a message on every edit. Check `event.origin` before you trust it.

Tulu Unicode:

```html
<script>
  window.addEventListener('message', (event) => {
    if (event.origin !== 'https://convert2tulu.com') return;
    const data = event.data;
    if (!data || data.source !== 'convert2tulu' || data.keyboard !== 'unicode') return;
    // data.text        Unicode Tulu-Tigalari string
    // data.codePoints  "U+113A1 U+113BB ..." 
    console.log(data.text);
  });
</script>
```

Baravu:

```html
<script>
  window.addEventListener('message', (event) => {
    if (event.origin !== 'https://convert2tulu.com') return;
    const data = event.data;
    if (!data || data.source !== 'convert2tulu' || data.keyboard !== 'baravu') return;
    // data.kannada  Kannada Unicode kept behind the scenes
    // data.baravu   Baravu ASCII. Not Tulu Unicode.
    console.log(data.kannada, data.baravu);
  });
</script>
```

There is no other channel across origins. Do not read `contentWindow` from another site; the browser will block it.

## Option 2 - Script tag

The snippet below is the **Tulu Unicode Keyboard**. It does not need a font file. Set `theme="dark"` for the dark theme. For the Baravu keyboard, use the Baravu script later in this section. For the Poster Maker, use `<script src="https://convert2tulu.com/tulu-poster.js"></script>` and `<tulu-poster theme="light" preset="square" font-url="https://yoursite.example/fonts/baravu_1.ttf"></tulu-poster>`. That poster element also accepts `theme="auto"`, which follows the visitor’s system theme. The keyboards do not.

One script. It loads `js/outputActions.js`, `js/unicode/mapping.js`, `js/unicode/converter.js`, and `js/unicode/keyboardLogic.js` from the same origin, and it loads Mallige Unicode from that origin too. Mallige Unicode is SIL OFL 1.1. convert2tulu.com sends `Access-Control-Allow-Origin: *` for that font file. Download also loads `js/watermark.js` from that origin.

```html
<script src="https://convert2tulu.com/tulu-unicode-keyboard.js"></script>
<tulu-unicode-keyboard id="tulu-unicode" theme="light" layout="wide"></tulu-unicode-keyboard>
```

`theme` is `light` or `dark`, the same values as the iframe `theme` query. Leave it off and the keys use the light built-in colours, unless the host page sets the `--tk-*` variables. There is no `auto` value.

Put the script before any code that reads the element. If you need the API immediately:

```html
<script>
  customElements.whenDefined('tulu-unicode-keyboard').then(() => {
    const kb = document.getElementById('tulu-unicode');
    kb.addEventListener('change', (event) => {
      // event.detail.text
      // event.detail.codePoints
      console.log(event.detail.text);
    });
  });
</script>
```

`element.text` is the Unicode string. `element.clear()` empties it.

| Attribute | Values | Default |
|---|---|---|
| `labels` | `tulu`, `kannada`, `iast` | `tulu` |
| `label-switch` | `show`, `hide` | `show` |
| `layout` | `auto`, `wide`, `compact` | `auto` |
| `theme` | `light`, `dark` | light built-in colours |
| `target` | CSS selector of your own output box | none (built-in box) |
| `persist` | `localStorage` key | none |
| `actions` | `show`, `hide` | `show` when the element has its own text box. Hidden when `target` is set, unless you set `show`. |

The action buttons are Copy Text, Download Image, Copy as Image, Debug, and Styling. They sit in the element’s shadow tree, so their CSS does not meet the host page. Download saves `tulu-text.png`, the same watermarked image as the full site, drawn in Mallige Unicode.

`layout="auto"` uses the wide arrangement from 600px of the element’s own width, and a sideways-scrolling vowel row below that. Give the element a container that is the full column width. Do not put it in a 200px sidebar.

CSS variables, set on the element: `--tk-bg`, `--tk-key-bg`, `--tk-fn-key-bg`, `--tk-key-color`, `--tk-key-shadow`, `--tk-key-border`, `--tk-vowel-hover-bg`, `--tk-accent`, `--tk-enter-bg`, `--tk-enter-color`, `--tk-key-size`, `--tk-label-size`, `--tk-gap`, `--tk-radius`, `--tk-output-bg`, `--tk-output-color`, `--tk-output-size`, `--tk-max-width`.

The release tag `v1.0.0` does not contain this keyboard. Load it from `https://convert2tulu.com/tulu-unicode-keyboard.js`, or from a later tag once one exists. Do not point this element at `cdn.jsdelivr.net/gh/chandukaup/convert2tulu@v1.0.0/`.

## Script tag: Baravu

Baravu fonts are not served to other sites. You host one `.ttf` or `.otf` from [Jai Tulunad](https://www.jaitulunad.in/) and pass it as `font-url`. Without `font-url` on another domain, the keys and the output do not render as Tulu.

```html
<script src="https://convert2tulu.com/tulu-keyboard.js"></script>
<tulu-keyboard
  id="tulu-baravu"
  theme="light"
  font-url="https://yoursite.example/fonts/baravu_1.ttf"
  layout="wide">
</tulu-keyboard>
```

`theme` is `light` or `dark`, the same values as the iframe. There is no `auto` value.

`https://cdn.jsdelivr.net/gh/chandukaup/convert2tulu@v1.0.0/tulu-keyboard.js` is the pinned release of this Baravu element only. It does not include the Tulu Unicode keyboard.

The script loads `js/outputActions.js`, `js/baravu/`, and `js/tulukeyboard/` from the same URL as itself. Download also loads `js/watermark.js` from that origin.

| Attribute | Values | Default |
|---|---|---|
| `labels` | `tulu`, `kannada`, `iast` | `tulu` |
| `label-switch` | `show`, `hide` | `show` |
| `layout` | `auto`, `wide`, `compact` | `auto` |
| `theme` | `light`, `dark` | light built-in colours |
| `font` | `baravu`, `baravu-mandara`, `mallige` | `baravu` |
| `font-url` | Absolute URL of one Baravu-family font on your server | none. Required off convert2tulu.com. |
| `target` | CSS selector of your own output box | none |
| `persist` | `localStorage` key | none |
| `actions` | `show`, `hide` | `show` when the element has its own text box. Hidden when `target` is set, unless you set `show`. |

The action buttons match the Tulu Unicode element. Copy Text copies Baravu ASCII. Download saves `tulu-text.png` drawn in the Baravu font. That file only looks like Tulu where a Baravu font is installed, same as Download Image on the full keyboard page.

`element.kannada` is the Kannada text. `element.baravu` is the Baravu ASCII. `element.clear()` empties it. The `change` event detail is `{ kannada, baravu }`.

With `font-url` set, the `font` attribute only names the CSS family. The glyphs come from that one URL. Tulu Sri is a different encoding and will not work.

CSS variables are the same list as the Tulu Unicode element, plus `--tk-tulu-only-color` for the orange dot on Tulu-only vowels.

To self-host, copy `tulu-keyboard.js`, `js/outputActions.js`, `js/watermark.js`, `js/baravu/`, and `js/tulukeyboard/` into one directory and keep those relative paths. You still set `font-url`.

## Fonts and credit

Mallige Unicode 1.019. Designer: Prahlad Prasad Tantry. Copyright 2022–2026. Licence: SIL Open Font License 1.1 (`assets/fonts/OFL-MalligeUnicode.txt`, also https://scripts.sil.org/OFL). Upstream: https://github.com/TantryTuluFonts/Mallige_unicode

If you ship the font file yourself, ship that licence text with it. Do not sell the font file on its own.

Baravu fonts are by Jai Tulunad. Follow their licence. convert2tulu does not give other sites those files.

## For an AI coding assistant

Paste this section into Claude, Grok, or Cursor and follow it. Do not invent a third keyboard, a font URL, or Unicode code points.

1. Decide which keyboard the page needs.
   - The visitor must paste the result into Word, a phone, or another site as Tulu script: use the Tulu Unicode iframe.
   - The visitor only needs the letters to look like Tulu inside this page, and they need the open e, long open e, or short u keys: use the Baravu iframe.
2. Put the matching iframe from the top of this file inside the page’s content column. Keep `allow="clipboard-write"` and `style="width: 100%; height: 1000px; border: 0;"`. On a light page, keep `&theme=light`. On a dark page, delete `&theme=light`. The action buttons are already in the frame, under the keys. Add `&actions=hide` only when the host page supplies its own copy and download controls.
3. Do not set a width in pixels. Do not wrap the iframe in a fixed 320px box. Do not shrink the height below 980px.
4. To store what was typed, add the `message` listener from this file for that keyboard. Reject every message whose `event.origin` is not `https://convert2tulu.com`. Read `data.text` for Tulu Unicode. Read `data.kannada` and `data.baravu` for Baravu. Do not treat `data.baravu` as Unicode.
5. Do not add keys or characters for `oA`, `OA`, or `XAuAX` on the Tulu Unicode keyboard. Unicode 18 has no code point for them. Do not map them to U+1138B (EE) or U+11384 (U).
6. Use the script tag only when the iframe cannot be used.
   - Tulu Unicode: the script URL is `https://convert2tulu.com/tulu-unicode-keyboard.js`. Set `theme="light"` or `theme="dark"`. Do not use `theme="auto"`. Do not use the jsDelivr `v1.0.0` URL. Do not set a `font-url`. Mallige Unicode loads from convert2tulu.com.
   - Baravu: set `theme="light"` or `theme="dark"`, and set `font-url` to a Baravu file the site owner hosts. If you do not have that file, use the Baravu iframe instead. Do not point `font-url` at convert2tulu.com Baravu files.
   - Poster Maker: `https://convert2tulu.com/tulu-poster.js` and `<tulu-poster theme="light">`. `theme` may be `light`, `dark`, or `auto`. `auto` follows the system theme. The keyboard elements do not accept `auto`.
7. Credit Mallige Unicode when the Tulu Unicode keyboard is on the page: Prahlad Prasad Tantry, SIL Open Font License 1.1, https://github.com/TantryTuluFonts/Mallige_unicode

A local check page is `tests/embedHost.html`. Open it from a local static server rooted at this repository.
