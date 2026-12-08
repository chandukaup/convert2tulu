# Tool to Convert Kannada Text to Tulu Script.

This tool helps you convert Kannada text into the Tulu script. It offers several conversion options:

### Standard Converter
- This option converts Kannada text into ASCII format and displays the Tulu script using the Baravu font from [Jai Tulunad](https://www.jaitulunad.in/)
- The original Kannada text and the converted Tulu script are displayed side by side for easy comparison.

### Single Textarea
- Similar to the Standard Converter, this option also converts Kannada text into ASCII format and uses the Baravu font from [Jai Tulunad](https://www.jaitulunad.in/)
- The conversion happens in real-time within a single text box.
- Note: Some features may not work well on mobile. For the best experience, it is recommended to use this tool on a desktop.
this only in desktop.

### Original Version
- The converts Kannada text to Malayalam and uses [TULUSRI](https://www.thetulufont.in/) font to display the text as Tulu script.

### Tulu Keyboard
- An on-screen keyboard for typing in Tulu script without a Kannada keyboard. Tap a consonant, then pick its vowel form from the row above it.
- Key labels can be shown in Tulu script, Kannada or IAST.
- Tulu-only sounds (marked with an orange dot) and the splitter have their own keys.
- The text is Kannada behind the scenes, shown with a Baravu font. It is not Unicode Tulu.

### Tulu Unicode Keyboard

Page: [/tulukeyboard-unicode](https://convert2tulu.com/tulukeyboard-unicode). `/unicode` redirects there.

This keyboard types real Tulu-Tigalari characters (U+11380–U+113FF). Copy Text copies those characters. The Baravu keyboard is a different tool and is unchanged.

Baravu text only looks like Tulu in a Baravu font. Tulu Unicode text is Unicode. Paste it into any app that has a Tulu-Tigalari font.

- Short e and o are not keys. The block encodes EE and OO only. Digits are ASCII 0–9.
- Three sounds on the Baravu keyboard have no Unicode character yet, so they are not on this keyboard:
  - `oA` — open e (ɛ), `ಎ` plus a zero-width joiner
  - `OA` — long open e (ɛ̄), `ಏ` plus a zero-width joiner
  - `XAuAX` — short u (ŭ), `ಉ` plus a zero-width joiner
- A virama at the end of a word stays U+113CE. A virama between two consonants is stored as the conjoiner U+113D0 so the font can draw a conjunct. The standard converter’s Tulu Unicode box uses the same rule.
- The letters are drawn with Mallige Unicode 1.019, designed by Prahlad Prasad Tantry (copyright 2022–2026) and licensed under the SIL Open Font License 1.1. The file and the licence are `assets/fonts/MalligeUnicode-v2.woff2` and `assets/fonts/OFL-MalligeUnicode.txt`. Upstream: [Mallige Unicode](https://github.com/TantryTuluFonts/Mallige_unicode).

All converters allow you to download the converted text as an image. You can customize the font color, weight, and size, as well as the background color. Additionally, you can upload your own background image before downloading.

## Greeting posters

The Poster Maker can open a ready-made greeting from a link. Nothing is stored on a server: the link is the poster.

New Year: [https://convert2tulu.com/poster?template=newyear](https://convert2tulu.com/poster?template=newyear)

A filled-in link looks like `https://convert2tulu.com/poster?v=1&t=newyear&n=Your%20name`. `v=1` is the version. The field names, defaults, and what a bad link does are in [docs/poster-share.md](docs/poster-share.md). That file is the contract if another site reuses the same links.

## Add a keyboard to your site

### Option 1 - Iframe

This is the **Baravu keyboard**. Change `tulukeyboard` to `tulukeyboard-unicode` for the Tulu Unicode Keyboard, or to `poster` for the Poster Maker. `theme=light` is light. Remove it for dark.

```html
<iframe
  src="https://convert2tulu.com/tulukeyboard?embed=1&theme=light"
  title="Tulu keyboard"
  allow="clipboard-write"
  style="width: 100%; height: 1000px; border: 0;"></iframe>
```

`allow="clipboard-write"` is for Copy as Image. The frame includes Copy Text, Download Image, Copy as Image, Debug, and Styling. Add `&actions=hide` to leave them out.

### Option 2 - Script tag

This is the **Tulu Unicode Keyboard**. `theme="light"` or `theme="dark"` matches the iframe. For Baravu, use `tulu-keyboard.js` and host a Baravu font. See [EMBED.md](EMBED.md).

```html
<script src="https://convert2tulu.com/tulu-unicode-keyboard.js"></script>
<tulu-unicode-keyboard theme="light" layout="wide"></tulu-unicode-keyboard>
```

Demos: [/embed-example-iframe](https://convert2tulu.com/embed-example-iframe) and [/embed-example-script](https://convert2tulu.com/embed-example-script). Parameters, `postMessage`, and a section for coding assistants are in [EMBED.md](EMBED.md).

## Online Demo
Online version is available at [https://convert2tulu.com](https://convert2tulu.com)