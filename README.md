# Fianarana Solfa

Offline web app (PWA) for learning tonic sol-fa in a Malagasy choir. Interface in Malagasy.

## Pages

| Page | What it does |
|---|---|
| 📚 **Lesona** | 11 chapters (clef theory, gamme & intervalles, gadona ×4, mineur, altérations, harmonie, reprise/D.C./D.S./legato, hira fohy incl. FFPM 1), 150+ fixed exercises, plus unlimited generated exercises per chapter (3–15 notes, 2–8 mesures) |
| 📖 **Hira** | Shared songs for the whole choir, **read-only**: list + search, open a song, play it with per-voice on/off, *Io ihany*, volume, octave, speed (50–130 %), loop, from/to; follows repeats/D.C./D.S.; PDF; "✍️ Adikao ao amin'ny Fanoratana" makes an editable copy. Each person's volumes/speed are remembered per song on their phone. |
| 🎙 **Hirao** | Sing one voice part with the métronome → sol-fa is written automatically → listen, correct, send to a voice (Solo/S/A/T/B) of a song in *Fanoratana solfa*. **📂 Rakitra feo → Solfa**: the same analysis on an audio file (mp3, m4a, wav, ogg, WhatsApp voice notes…; one clear voice, steady tempo, ≤ 10 min). Tempo and beat 1 come from the *Tempo* field and the first sound, or from tapping along while listening (≥ 8 taps). File decoded to mono 22 050 Hz, pitch every 25 ms, start nudged ±0.15 beat to align note beginnings. |
| ✍️ **Fanoratana solfa** | Sol-fa sheet typed beat by beat (Solo + S A T B + 2 lyric lines, 2/4 3/4 4/4 6/4 6/8; separators drawn automatically; empty beat = hold, empty measure = silence). Player per voice (on/off, "Io ihany", volume, octave), from/to measure, loop, métronome, count-in, playing beat highlighted. Lyrics are one box per beat (Solo lyrics under Solo, 2 choir lines under Basse; Tab moves beat by beat). Tempo word (top left) and author (top right). Typing `;` becomes `.,`. Low octave is a separate comma character `‚` (U+201A) shown small (light Spectral, 65 %), while the time comma of `.,` is a normal comma shown big (heavy Spectral, 125 %); typing `,` or `_` right after a note converts automatically (old songs and `₁` too). Fonts: `css/fonts/` (Spectral, SIL Open Font Licence). Up to 3 verse lines for the Solo and 3 for the choir (*Andininy solo / amboarampeo*). § can be at the start or at the end of a measure. PDF: 4–5 measures per line, each measure as wide as its notes need. **📱 Tsotra** (compact view, on by default on screens ≤ 700 px, switch in Fanoratana and in a Hira song): 3 measures per line (*Mesure isaky ny andalana* remembered separately), short labels, only the lines that contain something (chips *Aseho* to show/hide each line), 🏷 + × grouped under ⋯, song settings / play options / mixer folded, one-line mixer, keypad help folded. **▭ Hifidy mesure**: tap a measure number (a second one = a range) and choose the voices / lyrics / marks concerned, then 📋 copy, ✂ cut, 📥 paste (also into another song, or one voice into another voice), ⧉ duplicate, ⌫ clear, 🗑 delete (Ctrl+C / X / V / Delete on a computer). **🎼 Harmonisation**: writes Alto, Tenor and/or Bass from the Soprano (or Solo): chords chosen per beat / half measure / measure (Viterbi over the diatonic chords, major or minor detected from the last note, tonic at the end, dominant before it), voicing within singable ranges (sounding A G3–C5, T C3–G4, B F2–C4, with a preferred zone), complete chords, no crossing, ≤ an octave between S–A and A–T, smooth movement, no parallel fifths/octaves; written with the melody's rhythm so the lyrics fit; can leave measures that already have notes. **↶ Avereno** undoes these operations (20 steps). **🎹 Klavie** (option under the score): 2-octave keyboard labelled in sol-fa (black keys di ri fi si te), sounding in the song's key, octave ◀ ▶; tapping a key writes the note in the selected beat; **⏺ Raketo** = count-in + metronome (+ other voices, speed 50–100 %), the played notes are rounded to 1, ½ or ¼ beat and written into the chosen voice from the chosen measure; ↶ undoes it. Computer keys Z S X D C V G B H N J M / Q 2 W 3 E R 5 T 6 Y 7 U I. Mode **🎵 Tendry fotsiny** (play only, chords allowed, nothing written; ▶ plays the song and the key of the followed voice lights up). Delay: the phone's output delay (`SF.audio.outLat()`) is removed from recorded notes and from the playback highlight; extra correction −100…+300 ms in ⚙ Safidy. The piano uses its own light sustained sound. Measure marks (🏷 on each measure): nuance pp…ff, cresc., dim., rit., a tempo, free text, 𝄐 point d'orgue on any beat (that beat lasts twice as long when played), ‖: :‖ repeats, § Segno, Fine, D.C./D.S. al Fine, final double bar ‖ — playback follows them (option *Araho ny reprise*), nuances change the volume (`e.vol` in `js/audio.js`), and they are drawn in the PDF. Hira markers `{R} {/R} {S} {Fine} {DC} {DS}` are converted. Keypad for phones (🔢 Bokotra solfa: d r m f s l t, ' , . ., – ∅, di ri fi si te, arrows; the phone keyboard stays hidden). Examples: FFPM 1, Frère Jacques, a short Solo + choir example. Songs saved in the old **Hira** page are copied here once automatically (the Hira page and `js/editor.js` are no longer used). Several sheets, `.json` export/import, sol-fa text, print, and **📄 PDF** (A4, no voice labels, watermark «ZA SPaFi Toliara» on every page — `WATERMARK` in `js/takelaka.js`, made with jsPDF 4.2.1 in `js/vendor/`, MIT licence, loaded only when the button is pressed). Stored in localStorage key `sf.takelaka` (view id `takelaka`). Code: `js/takelaka.js` |
| 🎯 (top bar) | Pitch meter |

## Exercise types

- **sing**: sing the notes one by one (Gamme chapter only); one mesure of métronome first
- **singr**: sing in real sol-fa mesures with the métronome; one mesure count-in; optional other voices played by the app
- **echo**: the app plays hidden notes, you sing them back
- **ear**: listen and tap the sol-fa (no microphone)
- **tap**: tap the gadona (no microphone)

Add or edit exercises in `js/lessons.js` (format explained at the top of the file).
Repeats and jumps in a line: `{R} … {/R}` reprise, `{S}` segno, `{Fine}`, `{DC}`, `{DS}`.

## Notation

`d r m f s l t` · `d'` higher octave · `s,` lower octave · `|` measure · `:` beat · `d.r` half beats ·
`d.,r` ¾ + ¼ · `-` hold · empty = silence · `fi si ri di` dièse · `ta` (te) bémol.
Tenor and Bass sound one octave lower than written.

## Sharing songs with the choir (📖 Hira)

1. Write the song in **✍️ Fanoratana solfa**, then **📤 Avoaka (.json)**.
2. Put the `.json` file in the `hira/` folder of the app (delete a file to remove a song).
3. `source("deploy.R")` — it rebuilds `hira/index.json` (needs the R package `jsonlite`) and publishes.

Phones download the list and every song when they get the new version, so the songs can be read offline too.

## Running

- Microphone needs **https** (GitHub Pages) or `localhost`. Opening `index.html` directly (file://) works only for the non-microphone parts and without offline install.
- Local test from R: `servr::httd("/home/aroo/Documents/ZASpsafi/fianarana solfa")`
- ⚙️ settings show whether the app is saved for offline use (✅ / ⚠️). `sw.js` starts its background refresh synchronously (Safari on iPhone refuses `waitUntil()` after an `await`, which made opening fail) and falls back to the saved page on any error.
- After the first visit the app works offline (and updates itself even if `VERSION` was not changed — the phone re-checks every file in the background and asks to reopen the app when one changed): `sw.js` serves the app from the phone first (opens at once even with no or weak internet) and downloads a new version in the background when `deploy.R` has changed `VERSION`; a message then asks to reopen the app. In Chrome (Android): ⋮ → *Install app / Add to home screen*.
- Songs and progress are stored on each phone (localStorage). Share songs with the `.json` export.

## Publishing

`source("deploy.R")` — edit `remote_url` first. It bumps the version in `sw.js` (so phones get the update), commits and pushes with the system git.

## Limits

- Pitch detection is for **one voice at a time**. A full choir recording cannot be transcribed.
- Sing-to-sol-fa rhythm is quantised to the chosen grid; always check and correct the result.
- Noisy rooms and weak phone microphones cause errors: adjust *tolerance* and *mic sensitivity* in ⚙️.
