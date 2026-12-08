# Greeting poster links (version 1)

A greeting poster is stored in the page address. There is no login, no database, and no server. Opening the link rebuilds the poster. Another site can reuse this format by copying `js/poster/shareState.js`. The functions are `parse`, `encode`, `normalize`, and `defaults`. They do not need the canvas.

The version is `v=1`. A link with a different `v` is ignored and the poster opens blank.

## Open the New Year greeting

https://convert2tulu.com/poster?template=newyear

That is the same poster as:

https://convert2tulu.com/poster?v=1&t=newyear

`template=newyear` is the friendly name. Share buttons write the short `t=newyear` form.

Square is the default. A story-sized poster (9:16) adds `p=st` or the older `preset=story`:

https://convert2tulu.com/poster?v=1&t=newyear&p=st

## What a filled-in link looks like

https://convert2tulu.com/poster?v=1&t=newyear&n=Ravi&m=See%20you%20in%20Kudla

Kannada and Tulu text is UTF-8 percent-encoding, which is what `URLSearchParams` writes. This example is the name ರವಿ:

https://convert2tulu.com/poster?v=1&t=newyear&n=%E0%B2%B0%E0%B2%B5%E0%B2%BF

The same fields can be put in the hash (`#v=1&t=newyear&n=...`). Reading accepts that. Writing always uses the query string.

## Fields

Omitted fields use the template default. Colors are hex without `#`. Sizes are pixels from 16 to 240.

| Query | State field | Meaning |
|---|---|---|
| `v` | `v` | `1` |
| `t` | `template` | `newyear`, or omitted for a blank poster. `template` is accepted when reading. |
| `sc` | `script` | `b` Baravu, or `u` Unicode (Mallige Unicode). `script=baravu` and `script=unicode` are accepted when reading. |
| `p` | `preset` | `sq` square 1080×1080, `st` story 1080×1920, `po` portrait 1080×1350, `ba` banner 1920×1080. Full names are accepted. The older `preset` query is used when `p` is absent. |
| `g` | `greeting` | Main line, stored as Kannada. The New Year line is `ಪೊಸ ವರ್ಸದ ಎಡ್ಡೆಪ್ಪುಲು`. |
| `n` | `name` | Sender. Latin or Kannada. Empty shows “Your name”. |
| `m` | `message` | Optional extra line. Empty hides it. |
| `y` | `year` | `2027` on the New Year design. Present and empty hides the year. |
| `gc` `gs` | greeting color and size | |
| `nc` `nz` | name color and size | |
| `mc` `mz` | message color and size | |
| `yc` `ys` | year color and size | |
| `bg` | `background` | A hex color for a solid fill, or `g:START:END:ANGLE`. Angle is 0, 45, 90, 135, or 180. |

Text limits, in Unicode characters: greeting 120, name 80, message 120, year 16.

Baravu and Unicode are two ways to draw the same Kannada line. Baravu uses `convertKannadaToASCII` and a Baravu font. Unicode uses `convertKannadaToTuluUnicode` and Mallige Unicode. The keyboard still edits the Kannada source.

The New Year Kannada line converts to the Baravu string `epas vsfd eAewAwpApulu`. That check lives in `TuluPosterShare.newYearBaravuCheck`. Do not change the Baravu mapping to force the string. If it ever stops matching, the New Year template shows the owner’s Baravu string for that exact line and the check reports the difference.

Tulu-Tigalari has no short e. In the Unicode line, `ಎ` and `ೆ` stay Kannada letters. The poster draws those leftover letters in Noto Sans Kannada and the Tulu letters in Mallige Unicode.

## What is not in the link

Uploaded photos and extra shapes are not in version 1. A URL cannot hold them. `embed`, `theme`, and `accent` are page options, not poster state. They stay on the address when you are editing, and they are left off the link that Share copies, so the person who opens it gets the full poster page.

## Bad links

Unknown `v`: the poster opens blank. Unknown template, bad colors, bad sizes, and broken text fall back to the defaults. A link such as `?embed=1&theme=light&preset=portrait` is not a greeting link. The embed keeps working as before.

## Make your own

On a shared greeting the page shows **Make your own**. That opens `?template=newyear` with an empty name, still inside an embed if the poster is embedded.
