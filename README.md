# Wing

Detects insects by their wing beat. A light shines through a box onto a sensor; an insect that
flies through makes the light flicker, and the sensor's signal arrives through a sound card. Wing
listens to it, measures how fast the wings beat, and saves every insect to a table.

- **Live:** the signal as it comes in, with every detected insect pinned to it
- **Detections:** all insects, day by day, with their sound; download for Excel or as CSV
- **Analysis:** how many insects pass and when, which wing beats occur, and how they relate to
  temperature and time of day
- **How it works:** explains with pictures how Wing records, triggers and analyses, and why
- **Simulator:** invents insects, so everything can be tried without the box

The pages are in German and English; switch between them at the top right.

## Start it on a Mac

Once, in the Terminal ([Homebrew](https://brew.sh) must be installed):

```bash
brew install uv portaudio
```

Then, in this folder, every time:

```bash
uv run wing
```

Open <http://localhost:8000>. To stop, press Ctrl + C in the Terminal.

Wing starts with the **simulator**. To use the sensor, open *Settings*, choose *Sound card* and
pick your card. macOS then asks whether the Terminal may use the microphone; allow it, or the
signal stays completely silent.

## Set it up

1. Choose the sound card in *Settings*.
   To check the sensor and its cable, choose **Raw signal** below the curve on the *Live* page: it
   shows the input as it arrives, without filter or gain, so even a hand moved through the light is
   visible. For the next steps, go back to **Level**, the peak after filter and gain.
2. On the *Live* page, raise the **gain** until the background is just visible as a low, restless
   line. If a warning says the signal is too loud, turn it down on the card itself.
3. Press **Set threshold from background**. Everything above the dashed line is examined.
4. Knock on the box. The knock should appear in the curve, but not be pinned as an insect. If it is
   pinned, raise *Clarity* in *Settings*.

## Your data

Everything is in the folder `data`:

```
data/
  settings.json                      your settings
  soundcard/                         real insects
    detections/2026-12-23.csv        one table per day, one row per insect
    recordings/2026-12-23/….wav      the sound of each insect
  simulator/                         invented insects, always kept apart
```

You can copy, edit or delete these files at any time, even while Wing runs. To make a backup, copy
the folder. Please leave the `id` column as it is: it holds the exact time and the name of the
sound file.

| Column | Meaning |
| --- | --- |
| `id` | date, time and milliseconds; also the name of the WAV file |
| `time`, `utc_offset` | local time, and its difference from UTC |
| `frequency_hz` | wing beats per second |
| `amplitude` | how strong the signal was, 1 = full scale, including the gain |
| `clarity` | how regular the wing beat was, 0 to 1 |
| `duration_ms` | how long the insect was in the light |
| `temperature_c` | temperature, empty if unknown |
| `gain` | the gain at that moment |
| `recording` | name of the WAV file, empty if none was kept |

The WAV files contain the untouched signal, without gain or filter.

## If something is wrong

| What you see | What to do |
| --- | --- |
| "The input is completely silent" | Check the cable. On a Mac: System Settings → Privacy & Security → Microphone → allow Terminal, then restart Wing. |
| "The signal stays above the threshold" | Press *Set threshold from background*. |
| Many insects at exactly 100 Hz (120 Hz in America) | A lamp flickers into the box. Shield it, or raise the threshold. |
| Insects are missed | Raise the gain or lower the threshold. If they are counted as "without a clear wing beat", lower *Clarity*. |
| "address already in use" | Wing is already running in another window. Otherwise use `uv run wing --port 8001`. |

`uv run wing --help` lists all options. With `--host 0.0.0.0`, other computers in your network can
open the page as well; there is no password, so only do that in a network you trust.

## Change the program

| To change… | look in |
| --- | --- |
| how insects are detected | `src/wing/detection/detector.py` (explained at the top) |
| how the wing beat is measured | `src/wing/detection/frequency.py` |
| the simulated insects | `src/wing/audio/simulator.py` |
| the files | `src/wing/storage.py` |
| the numbers behind the plots | `src/wing/analysis.py` |
| where the temperature comes from | `src/wing/temperature.py` |
| the pages | `frontend/src/pages/` |
| a sentence on the pages | `frontend/src/texts/de.ts` (German) and `en.ts` (English) |

**Temperature:** only the simulator has one so far. To connect a real thermometer, read it in
`src/wing/temperature.py`; files and plots then use it without further changes.

After changing Python code, run the tests and start Wing again:

```bash
uv run pytest
```

The pages are written in React and need [Node.js](https://nodejs.org), but only to change them.
The finished pages are in `src/wing/web`. After a change, build them again:

```bash
cd frontend && npm install && npm run build
```

To correct a sentence, change it between the quotation marks in `de.ts` or `en.ts`; the file says at
the top what to keep. Then build the pages again as above.
