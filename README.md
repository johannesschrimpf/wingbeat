# Wing

Detects insects by their wing beat. A light shines through a box onto a sensor; an insect that
flies through makes the light flicker, and the sensor's signal arrives through a sound card. Wing
listens to it, measures how fast the wings beat, and saves every insect to a table.

- **Live:** the signal as it comes in, with every detected insect pinned to it, and why other peaks
  were ignored
- **Detections:** all insects, day by day, with their sound and a picture of how their frequencies
  change; download for Excel or as CSV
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

For a device that stays at the insect box, see [Run it on a Raspberry Pi](#run-it-on-a-raspberry-pi).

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
| Insects are missed | Raise the gain or lower the threshold. If they are above the threshold but not saved, *Ignored signals* on the *Live* page says why and what helps. |
| "More than one connected sound card is called …" | Unplug all but one of them. Wing never guesses, because it might pick the wrong one. |
| "The disk is full" | Move old recordings to another computer. Wing pauses when less than 100 MB are free and continues by itself once there is space. |
| "address already in use" | Wing is already running in another window. Otherwise use `uv run wing --port 8001`. |

`uv run wing --help` lists all options. With `--host 0.0.0.0`, other computers in your network can
open the page as well; there is no password, so only do that in a network you trust.

## Run it on a Raspberry Pi

A Raspberry Pi can stay at the insect box and run Wing for weeks. You open the page from any other
computer in the same network.

The installation was tried out in a 64-bit Debian 13 container, the system behind Raspberry Pi OS,
but not yet on a real Raspberry Pi. What only the real device can show is listed at the end, under
*Check once at the box*.

### 1. Prepare the memory card

You need a Raspberry Pi 3, 4, 5, 400, 500 or Zero 2 W. Older ones do not work: numpy and scipy have
no ready-made packages for their 32-bit system.

Write the card on your computer with
[Raspberry Pi Imager](https://www.raspberrypi.com/software/):

- System: *Raspberry Pi OS (other)*, then **Raspberry Pi OS Lite (64-bit)**
- Host name `wing` and user name `wing`, with a password of your own. If you choose other names, use
  them in the commands below.
- Your Wi-Fi, unless you use a network cable
- Your **time zone**, because it decides which day an insect belongs to
- Switch on **SSH** with password, so you can type commands from another computer

Put the card into the Raspberry Pi, connect the sound card and then the power. After a few minutes,
connect from the Terminal on your Mac:

```bash
ssh wing@wing.local
```

Everything marked "on the Raspberry Pi" is typed into this window. Check the system first; the answer
must be `aarch64`:

```bash
uname -m
```

### 2. Install Wing

**On the Raspberry Pi**, install what Wing needs. PyAudio, the part that talks to the sound card, has
no ready-made package for Linux and is built during the installation. If a command asks whether to
continue, answer with `y`:

```bash
sudo apt update
```

```bash
sudo apt install build-essential python3-dev portaudio19-dev alsa-utils rsync
```

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Then type `exit` and connect again, so that the new command `uv` is found.

**On the Mac**, in this folder, copy the program over. Your data is left out:

```bash
rsync -a --exclude .venv --exclude node_modules --exclude .git --exclude .claude --exclude /data ./ wing@wing.local:wing/
```

**On the Raspberry Pi**, finish the installation:

```bash
cd ~/wing && uv sync --no-dev
```

### 3. Start it automatically

**On the Raspberry Pi**, install the service. From then on Wing starts with the Raspberry Pi, also
after a power cut, and starts again if it ever stops because of an error. If you have started Wing by
hand, stop it first with Ctrl + C.

Go to the folder that contains Wing. If yours is not `~/wing`, use its name here; the next command
fills your folder and your user name into the service by itself:

```bash
cd ~/wing
```

```bash
sed "s|USERNAME|$USER|; s|FOLDER|$PWD|" raspberry-pi/wing.service | sudo tee /etc/systemd/system/wing.service
```

```bash
sudo systemctl enable --now wing
```

Open <http://wing.local:8000> on any computer in the network. If the name is not found, use the
address that `hostname -I` shows on the Raspberry Pi, for example `http://192.168.1.20:8000`.

There is **no password**: everybody in this network can see and delete the insects and change the
settings. Only do this in a network you trust, and never open port 8000 to the internet.

Then choose the card in *Settings* and continue with [Set it up](#set-it-up). Wing finds the card by
its name, whatever number Linux gives it after a restart. If it is reported as not connected although
it is plugged in, another program may be using it.

| To… | type on the Raspberry Pi |
| --- | --- |
| see whether Wing is running | `systemctl status wing` |
| read the last messages | `sudo journalctl -u wing -n 50` |
| follow the messages live (stop with Ctrl + C) | `sudo journalctl -u wing -f` |
| stop or start Wing | `sudo systemctl stop wing`, `sudo systemctl start wing` |
| switch the Raspberry Pi off properly | `sudo poweroff` |

The messages only go back to the last start of the Raspberry Pi: it keeps them in memory to spare the
memory card.

**A new version of Wing:** repeat the `rsync` command on the Mac, or type `git pull` in Wing's folder
if you got it from GitHub. Then type `uv sync --no-dev` in that folder on the Raspberry Pi and
`sudo systemctl restart wing`. Your data stays as it is.

**A backup of your data**, on the Mac:

```bash
rsync -a wing@wing.local:wing/data/ ~/wing-data/
```

### 4. Set the input volume

The sound card has its own volume, before the gain in Wing. These steps come from the manuals and the
source code of the driver; the names on your card can differ a little. On the Raspberry Pi:

```bash
alsamixer
```

1. Press **F6** and choose the USB sound card.
2. Press **F4** to see its inputs. The arrow keys left and right choose one, usually *Mic*; up and
   down change the volume. Watch the *Live* page of Wing at the same time. If the signal is reported
   as too loud, turn it down.
3. Press **F5** to see all controls and look for **Auto Gain Control**. Switch it off with the **M**
   key, so that it shows `MM`. It turns quiet signals up and loud ones down by itself, so strengths
   could not be compared any more, and the threshold would no longer fit. Not every card has it.
4. Leave with **Esc** and save the values:

```bash
sudo alsactl store
```

They are then restored at every start. Do not leave this command out: otherwise they are only saved
when the Raspberry Pi is switched off properly, not when the power fails. Keep the volume the same
during a series of measurements, because `amplitude` depends on it.

### 5. Keep the clock right

Most Raspberry Pis have no clock that runs without power. With a network they set the time by
themselves shortly after the start. **Without a network, the time is wrong after every power cut:** it
continues roughly where it stopped, so it is late by as long as the power was off. The insects are
saved, but with the wrong time, and this cannot be seen later. `timedatectl` shows the time, the time
zone, and whether the clock is synchronized.

| Option | What to do |
| --- | --- |
| Network at the box | Nothing. This is the easiest way. |
| Raspberry Pi 5 without a network | It has a clock, but needs the official battery at the connector *BAT* ([instructions](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html), section *Real Time Clock*). To charge it, add the line `dtparam=rtc_bbat_vchg=3000000` to `/boot/firmware/config.txt` and restart. Only for the rechargeable battery! |
| Other models without a network | Add a clock module with a battery, for example a DS3231, switch on I2C with `sudo raspi-config`, add the line `dtoverlay=i2c-rtc,ds3231` to `/boot/firmware/config.txt` and restart. |
| By hand, after every power cut | `sudo date -s "2026-12-23 14:30"` |

### 6. Space for recordings

One second of sound needs about 88 KB at 44,100 samples per second. Wing only keeps the moment when an
insect passes: about 0.2 seconds more than the passage itself, and never more than about 3 seconds.

| Insects per day | with half a second of sound each | 25 GB last for |
| --- | --- | --- |
| 1,000 | 44 MB per day | 1½ years |
| 10,000 | 440 MB per day | 8 weeks |
| 50,000 | 2.2 GB per day | 11 days |

About 25 GB are free on a 32 GB card. `df -h ~` shows how much is left. The tables are tiny; without
*recordings* in the settings, the card practically never fills up.

When less than 100 MB are free, Wing pauses, says so on the *Live* page and in the messages, and
continues by itself once there is space again. To make space, copy the folder
`~/wing/data/soundcard/recordings` to another computer and delete the oldest days on the Raspberry Pi.
The rows in the tables stay.

### Check once at the box

These points depend on the real device and could not be tested beforehand:

- [ ] The installation runs through, and <http://wing.local:8000> opens on another computer.
- [ ] The sound card is listed in *Settings*, also while Wing listens to it, and *Raw signal* shows a hand moving through the light.
- [ ] Pull the power plug and put it back: after a few minutes Wing listens again, with the same card.
- [ ] Unplug the sound card: the *Live* page says so. Plug it in again: Wing continues by itself.
- [ ] After a restart, `alsamixer` still shows your volume, and *Auto Gain Control* is still off.
- [ ] The signal of a steady, repeated movement does not slowly become stronger or weaker.
- [ ] `timedatectl` shows the right time and time zone, also after a power cut.
- [ ] After a day, `systemctl status wing` shows no restarts, and `top` shows a low processor load.

## Change the program

| To change… | look in |
| --- | --- |
| how insects are detected | `src/wing/detection/detector.py` (explained at the top) |
| how the wing beat is measured | `src/wing/detection/frequency.py` |
| the picture of the frequencies over time | `src/wing/detection/spectrogram.py` |
| the simulated insects | `src/wing/audio/simulator.py` |
| the automatic start on a Raspberry Pi | `raspberry-pi/wing.service` |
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
