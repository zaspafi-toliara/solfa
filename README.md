# Fianarana Solfa

Offline web app (PWA) for learning tonic sol-fa in a Malagasy choir. Interface in Malagasy.

## Pages

| Page | What it does |
|---|---|
| 📚 **Lesona** | 11 chapters (clef theory, gamme & intervalles, gadona ×4, mineur, altérations, harmonie, reprise/D.C./D.S./legato, hira fohy incl. FFPM 1), 150+ fixed exercises, plus unlimited generated exercises per chapter (3–15 notes, 2–8 mesures) |
| 🎙 **Hirao** | Sing one voice part with the métronome → sol-fa is written automatically → listen, correct, send to a voice (Solo/S/A/T/B) of a song in *Fanoratana solfa* |
| ✍️ **Fanoratana solfa** | Sol-fa sheet typed beat by beat (Solo + S A T B + 2 lyric lines, 2/4 3/4 4/4 6/4 6/8; separators drawn automatically; empty beat = hold, empty measure = silence). Player per voice (on/off, "Io ihany", volume, octave), from/to measure, loop, métronome, count-in, playing beat highlighted. Lyrics are one box per beat (Solo lyrics under Solo, 2 choir lines under Basse; Tab moves beat by beat). Tempo word (top left) and author (top right). Typing `;` becomes `.,`. Keypad for phones (🔢 Bokotra solfa: d r m f s l t, ' , . ., – ∅, di ri fi si te, arrows; the phone keyboard stays hidden). Examples: FFPM 1, Frère Jacques, a short Solo + choir example. Songs saved in the old **Hira** page are copied here once automatically (the Hira page and `js/editor.js` are no longer used). Several sheets, `.json` export/import, sol-fa text, print, and **📄 PDF** (A4, no voice labels, made with jsPDF 4.2.1 in `js/vendor/`, MIT licence, loaded only when the button is pressed). Stored in localStorage key `sf.takelaka` (view id `takelaka`). Code: `js/takelaka.js` |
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

## Running

- Microphone needs **https** (GitHub Pages) or `localhost`. Opening `index.html` directly (file://) works only for the non-microphone parts and without offline install.
- Local test from R: `servr::httd("/home/aroo/Documents/ZASpsafi/fianarana solfa")`
- After the first visit the app works offline. In Chrome (Android): ⋮ → *Install app / Add to home screen*.
- Songs and progress are stored on each phone (localStorage). Share songs with the `.json` export.

## Publishing

`source("deploy.R")` — edit `remote_url` first. It bumps the version in `sw.js` (so phones get the update), commits and pushes with the system git.

## Limits

- Pitch detection is for **one voice at a time**. A full choir recording cannot be transcribed.
- Sing-to-sol-fa rhythm is quantised to the chosen grid; always check and correct the result.
- Noisy rooms and weak phone microphones cause errors: adjust *tolerance* and *mic sensitivity* in ⚙️.
