# What a real wing beat signal looks like

Research notes for Wing, written 2026-12-23. The question: what does the signal of an optical
wing beat sensor (a light on one side, a light sensor on the other) look like, and what does that
mean for Wing's detection and simulator?

## How to read this document

- **"Source says"** is what a paper or web page states. Every such number has a link.
- **"My conclusion"** is my own reasoning or arithmetic from those numbers. It is marked, because it
  is less certain than the sources.
- **"Nothing reliable found"** marks gaps. I did not fill them from memory.
- A **†** after a claim means a research helper read it and I did **not** re-read it myself. Claims
  without † were checked by me against the text of the source on 2026-12-23. The sources list at
  the end repeats this for each source.
- No dataset or audio file was downloaded. Papers that are PDFs were read through the fetch tool,
  and **that tool kept copies**: 16 PDF files (among them arXiv 1403.2654, Zenodo 54661, the EUSIPCO
  2018 paper, a Lund conference PDF, a UCR moths PDF and two archive.org scans), plus 5 browser
  screenshots, in this session's `tool-results` folder under `~/.claude/projects/`. I did not ask for
  that; they can be deleted.
  Sizes of datasets are as stated on their pages.
- **Browsable version with pictures** (private artifact, same content plus 14 figures from open-access
  papers, charts and plots from the motor test): <https://claude.ai/artifact/UkW6GxZJMkBKALJNdUburQ>.
  For the pictures I downloaded 14 image files from the article pages of six open-access papers (9 are
  used; 5 were looked at and not used) and cropped 5 more figures out of the saved PDFs. The licence
  of the article and of each used figure was checked on its page (CC BY, CC BY-SA for KInsecta). The
  files are in my scratch folder, not in the project. Credit and licence sit under each picture on the page.
  The two motor recordings were opened read-only; no audio is embedded.

## Summary

- **One insect = one short burst.** About 100 ms long (30 ms to 300 ms), a smooth swell and fade
  with a slow "body shadow" underneath and the fast wing flicker on top. A mosquito beats its wings
  roughly 20–45 times during that.
- **Spectrum.** A tall peak at the wing beat frequency, weaker overtones at two, three, four times
  that. In most of the shadow-sensor spectra I looked at the fundamental is the tallest peak, but in
  two of six (read by eye from figures) the second peak is as tall or taller. Backscatter sensors
  can also have a louder overtone; **no source says how often**.
- **Frequencies.** Female mosquitoes about 320–560 Hz, male mosquitoes 460–900 Hz, flies, honeybees
  and bumblebees 130–230 Hz, hoverflies about 180 Hz, wasps and hornets 100–150 Hz, moths 7–80 Hz.
- **Temperature.** Mosquitoes beat about 1–3.4 % faster per °C (8–12 Hz per °C for females), moths
  roughly 1 %, honeybees about 0 or slower when it is warmer. Wing's simulator uses 1 % for all.
- **Hardware.** Every published insect sensor has its own amplifier before the recorder, and
  most switch the LED very fast to ignore room lamps. Nobody published a bare photodiode into a
  microphone input for insects. Expect to need a preamplifier; the cardboard test in 4.3 tells you.
- **Datasets.** The Kaggle "Wingbeats" set (279,566 mosquito clips, CC0) is the most useful for
  testing detection; the Rothamsted aphid and beetle CSV (88 MB) is the best small first test.
  Neither is continuous, so neither tests false triggers.
- **For Wing.** The detector handled every clean synthetic passage I tried inside its 50–1,200 Hz
  range. Weak spots are the default 50 Hz lower limit (moths need it set lower; the new slow search
  then finds a 40 Hz test moth), a simulator that is too clean and too loud, and a flat 1 %
  temperature slope. Details and 17 suggestions are in section 6.

### Words you need

| Word | Meaning |
| --- | --- |
| **Wing beat frequency** | How often the wings go up and down per second, in Hz. 450 Hz = 450 beats per second. |
| **Fundamental** | The signal's main frequency, equal to the wing beat frequency. |
| **Overtone** (harmonic) | A weaker copy of the signal at two, three, four… times the fundamental. A 450 Hz insect also puts a little energy at 900, 1,350 Hz and so on, because a wing's shadow is not a perfectly smooth wave. |
| **Spectrum** | A picture of how much signal there is at each frequency. A wing beat shows as a tall peak with smaller peaks to its right. |
| **Shadow sensor** | Light shines straight onto the sensor and the insect blocks a little of it. This is what Wing's box is. |
| **Backscatter sensor** | The light shines out, and the sensor catches what bounces off the insect. Sharper "glints" from the wings, so more overtones. Several papers below use these; their findings do not all carry over to a shadow sensor. |
| **SNR** (signal to noise) | How much louder the insect is than the background hiss, in decibels (dB). 20 dB = 10 times louder in amplitude, 30 dB = about 32 times, 40 dB = 100 times. |
| **Step** | One unit of the sound card's 16-bit number, which runs from −32,768 to +32,767. "33 steps" is 0.1 % of full scale. |

---

## 1. What one insect crossing the light looks like

### 1.1 Over time: a short burst, about a tenth of a second

**Source says**

| What | Value | Source |
| --- | --- | --- |
| Typical length of one passage | about 100 ms; the authors set their detector window to 100 ms because that is about the average length of a flying sound. Cages 20–40 insects of one species, 20.5–22 °C | [Chen 2014][chen14] (laser line and phototransistor array) |
| Mean transit time through a laser beam (2 cm wide †) | 127 ms, but from a few ms up to 1,300 ms; the insect sometimes hovers or turns | [Genoud 2018][gen18] (lidar-type backscatter, 18 ± 1 °C) |
| Mean event length after their processing | 85.6 ms (frequency resolution 11.7 Hz) | [Kirkeby 2021][kirk21] (backscatter) |
| Fast direct crossing | 30–50 ms; slow or turning flight up to 300 ms and more. One example event lasted 200 ms (olive fruit fly, 18 °C) | [Potamitis 2015][pot15] (shadow sensor, 4 infrared LEDs and 10 photodiodes) |
| Whole event as stored by a trap sensor | 5,000 samples at 8 kHz = 0.625 s, of which 1,000 samples (125 ms) are from before the trigger | [Potamitis and Rigakis 2016][pr16] (shadow, 22 photodiodes) |
| Event length in the Kaggle "Wingbeats" mosquito cages | "typically 200–600 ms" | [Kaggle discussion "WHAT, HOW, WHY"][kaggle-disc] (shadow, 6 insectary cages) |

**My conclusion**

- A passage lasts **roughly 30 ms to 300 ms, and about 100 ms is the typical length**. Longer
  events come from insects that hover in the beam or fly through a wide opening.
- Number of wing beats inside one passage (my arithmetic, none of the sources states a count):
  100 ms × 450 Hz = about 45 beats for a mosquito; 100 ms × 230 Hz = about 23 for a honeybee;
  40 ms × 450 Hz = about 18 for a fast mosquito crossing; 150 ms × 40 Hz = about 6 for a moth.
- Shape: it swells and fades, because the insect enters the beam, crosses the brightest part and
  leaves. Genoud describes the envelope as roughly Gaussian (a smooth bell) with sharp extra peaks
  when the wings change orientation †. A helper's reading of one spectrogram figure puts an
  *Aedes aegypti* burst at about 150 ms with a slow hump followed by fast bursts † ([Fanioudakis
  2018][fan18], Fig. 1).

### 1.2 Slow body shadow and fast wing flicker

**Source says**

- The body causes a slow change in the light; the wings ride on it as a fast flicker. In the
  [Fanioudakis 2018][fan18] paper's example spectrum "the main body movement is picked up at
  frequencies below 100 Hz", with significant power from about 0 to 80 Hz, and the wing beat
  fundamental near 550 Hz.
- [Potamitis and Rigakis 2016][pr16]: frequencies below 100 Hz are due to the body moving through the
  field of view and are "typically dropped in classification tasks".
- [Chen 2014][chen14] also saw 60 Hz hum from American domestic electricity bleeding into the
  recordings through inadequate filtering in power transformers and removed it by spectral subtraction.
- How big is the wing flicker compared with the whole light? One design assumption and one example:
  - [Potamitis and Rigakis 2016][pr16] assume that an insect in front of one of their 22 photodiodes
    changes that diode's light by about 30 %, which they turn into 13 mV on a 1 V total, so they
    planned for 100 times amplification.
  - [Saha 2024][saha24], Fig. 2a, shows one insect signal in volts (a 36 m laser link): background
    about 1.55 V, body dip about 20 mV, wing dips a further 16 mV or so (values read by eye from the
    figure). That is about 1.3 % for the body and 1.0 % for the wings. Their electronics are not
    described in what I read, so the gain is unknown.

**My conclusion**

- 30 % on one of 22 diodes is 0.3 / 22 = about 1.4 % of the total light, an assumption. Saha's
  one example gives about 1 % for the wings, so both point to **a wing flicker of about 1 % of the
  light**; with one example this is a rough size, not a rule. A mosquito in a larger beam will be
  smaller still.
- The slow part is a smooth hump lasting the whole passage (about 100 ms), which by itself has
  little energy above roughly 20 Hz. The published spectra show body-related power up to 80–100 Hz,
  presumably from the insect turning and its wings changing angle.

### 1.3 Spectrum: fundamental and overtones

**Source says**

- Shadow sensors: in [Chen 2014][chen14]'s example spectrum (Fig. 5) the highest peak is the
  fundamental at 354 Hz, with some overtones at whole multiples of it. The authors take the highest peak
  as the wing beat frequency, so their method assumes the fundamental is the strongest.
- [Potamitis 2015][pot15], Fig. 2: the olive fruit fly's fundamental "typically drifts between 170 and
  210 Hz". [Potamitis 2014][pot14]: the housefly shows 220 Hz and its first overtone at 440 Hz.
- Number of visible overtones: 5 or 6 in a single *Aedes albopictus* in free flight (read from a
  figure †, [Potamitis and Rigakis 2016][pr16] Fig. 11).
- Backscatter sensors have many more overtones: "often exceeds 20" at 30–35 dB SNR
  ([Rigakis 2019][rig19]).
- **How often is an overtone louder than the fundamental? No percentage is given anywhere I
  looked.** The statements are qualitative:
  - [Brydegaard 2015][bryd15] (backscatter): the fundamental is "not necessarily stronger" than the overtones.
  - [Kirkeby 2021][kirk21] (backscatter): taking the highest peak "could be wrong in some cases where the
    first harmonic is strongest".
  - [Genoud 2018][gen18]: the fundamental's strength depends on how the insect is oriented †.
- Within one passage the frequency is not perfectly steady: per-event uncertainty of ±2 to ±50 Hz
  attributed to the frequency changing during the transit †
  ([Genoud 2018][gen18]); the harmonics are smeared (not sharp lines) in short, manoeuvring events †
  ([Fanioudakis 2018][fan18]).

**My conclusion**

- Every *statement* that an overtone can win comes from a backscatter sensor. But two shadow-sensor
  *figures* show it too (my reading by eye): in [Potamitis 2015][pot15] Fig. 2 the second peak
  (about 335 Hz) is taller than the first (about 170 Hz), and in the right-hand example of
  [KInsecta 2024][kins24] Fig. 4 (a *Drosophila*) the second peak is a little taller than the first.
  The other four shadow-sensor spectra I looked at have the fundamental on top: [Potamitis 2015][pot15]
  Fig. 3 (housefly), [Potamitis and Rigakis 2016][pr16] Fig. 11, [Saha 2024][saha24] Fig. 2b and the
  left-hand example of KInsecta Fig. 4. That is six spectra, not a rate; I cannot give a percentage and
  the geometry of your box may differ. Wing's ÷2, ÷3, ÷4 check therefore matters.
- A 100 ms passage cannot give a frequency sharper than about 10 Hz (1 / duration; see the 11.7 Hz
  in [Kirkeby 2021][kirk21]), and a 40 ms passage only about 25 Hz. Differences of 10–20 Hz between
  two single insects mean little; averages over many passages are what carry information.

### 1.4 Males, females and how clean the signal is

- [Chen 2014][chen14] separated male from female mosquitoes (*Aedes aegypti* †) with 97.47 % accuracy
  using only the wing beat frequency and 99.22 % using the whole spectrum (1,000 training examples
  per sex), so frequency does nearly all the work.
- [Genoud 2018][gen18], Table 1 (18 ± 1 °C): all males beat faster than females; overall 617 ± 3 Hz
  against 408 ± 5 Hz. Per species, male / female: *Ae. albopictus* 681 / 456, *Ae. aegypti* 628 / 425,
  *Culex* 541 / 344 Hz.
- I found **nothing** on how male and female differ in overtones or envelope.
- [Chen 2014][chen14] used cages with one species and 20–40 insects to limit overlapping sounds. How
  often two insects overlap in a real trap, and how that looks, is **not stated reliably** in what I read.

---

## 2. Wing beat frequencies by group

All values are the *fundamental* in beats per second. **Method matters**: insects held by a thread
(tethered) beat slower than free fliers, and the temperature differs between studies, so read the
temperature column. "n/s" = not stated in the source.

| Group | Sex | Wing beats per second | Temperature | How measured | Source |
| --- | --- | --- | --- | --- | --- |
| **Mosquito**, *Aedes aegypti* | ♀ | 425 ± 24 | 18 ± 1 °C | free, backscatter | [Genoud 2018][gen18] |
| | ♀ | 442 at 18 °C up to 557 at 32 °C (my calculation from the paper's equation, see section 3) | 18–32 °C | free, microphone | [Villarreal 2017][vill17] |
| | ♀ | 514 ± 5 (standard error) | 25 ± 1 °C † | tethered, microphone † | [Gesto 2018][gesto18] |
| | ♀ | 480 (range 416–527) | colony at about 26 °C, recording n/s | microphone | [Aldersley 2016][ald16] |
| | ♂ | 628 ± 54; 698 ± 7 (standard error); 691 (range 492–880) | 18 °C; 25 °C; n/s | same three studies | [Genoud 2018][gen18], [Gesto 2018][gesto18], [Aldersley 2016][ald16] |
| **Mosquito**, *Ae. albopictus* | ♀ / ♂ | 456 ± 41 / 681 ± 59 | 18 ± 1 °C | free, backscatter | [Genoud 2018][gen18] |
| | ♀ / ♂ | 499 ± 18 / 704 ± 50 | 27 ± 2 °C † | free, microphone † | [Rajan 2025][rajan25] |
| | ♀ / ♂ | 517 ± 62 / 687 ± 113 | 20.5–31.5 °C, mean 24.5 | free, microphone | [Augustin 2026][aug26] |
| **Mosquito**, *Culex* | ♀ / ♂ | 344 ± 20 / 541 ± 34 (species not identified) | 18 ± 1 °C | free, backscatter | [Genoud 2018][gen18] |
| | ♀ / ♂ | 415 ± 18 / 534 ± 34 (*Cx. quinquefasciatus*) | 27 ± 2 °C † | free, microphone † | [Rajan 2025][rajan25] |
| | ♀ / ♂ | 324 ± 36 / 578 ± 77 (*Cx. pipiens*) | 20.5–31.5 °C | free, microphone | [Augustin 2026][aug26] |
| **Mosquito**, *Anopheles gambiae* | ♀ / ♂ | 389 ± 30 / 591 ± 46 | 21–22 °C | tethered, microphone | [Su 2020][su20] |
| | *An. darlingi* ♀ / ♂ | tethered 362 ± 33 / 553 ± 78; free flight 456 ± 33 / 709 ± 42 | n/s in the text I read | tethered and free | [Montoya 2021][mont21] |
| **Mosquitoes overall** | | males are about 1.3 to 1.8 times faster than females in the rows above (my calculation) | | | |
| **Midges** | | **nothing species-specific verified.** A review says wing beat frequencies reach up to 1,000 in the smallest insect species; it names no species, sex or temperature | n/s | review sentence | [Hedenström 2014][hed14] |
| **Housefly** *Musca domestica* | n/s | 220, with its first overtone at 440 | n/s | optical sensor, insect held in the beam | [Potamitis 2014][pot14] |
| **Olive fruit fly** *Bactrocera oleae* | both sexes | typically drifts between 170 and 210; 140 at 15 °C up to 215 at 35 °C (read from a plot) | 15–35 °C | optical sensor, cage | [Potamitis 2015][pot15], [Potamitis and Rigakis 2016][pr16] (Fig. 8) |
| **Other flies** | n/s | *Sarcophaga crassipalpis* 169, *Calliphora dubia* 186, *Lucilia sericata* 213, *Musca vetustissima* 224 | 26 °C | free flight in a room | [Pinto 2022][pinto22] |
| **Fruit flies** (*Drosophila*) | | **nothing I could verify.** The study measured *D. melanogaster* and *D. suzukii* optically, but the frequencies are only in figures | 22 ± 0.6 °C | optical | [Kalfas 2022][kalfas22] |
| **Honeybee** *Apis mellifera* | worker | 231.5 ± 21.1 in a tent; the paper cites 251 Hz from earlier work | n/s | optical | [Herrera 2023][herr23] |
| **Bumblebee** *Bombus terrestris* | worker | medians 178–193 in flight cages; earlier work 169.9 ± 11.2 | lab, hives kept at 25 °C | optical | [Chatzaki 2023][chat23] |
| **Wasps and hornets** | worker | *Vespula germanica* 148, *Vespa crabro* 100 (earlier work cited by the paper; the paper's own values are in a figure) | n/s | optical | [Herrera 2023][herr23] |
| **Hoverflies** (Syrphidae) | | average over 8 species about 180 ± 40; per-species values only in a figure | n/s | high-speed video | [Le Roy 2025][leroy25] |
| **Moths** | | migratory moths and butterflies (Lepidoptera, 77 species in three orders studied): 6.7–81.3; lacewings 19–31; dragonflies and damselflies 18–38 | 25 ± 1 °C (incubator) | measured on single insects | [Yu 2022][yu22] |
| | | small moth *Plutella xylostella* 31.4–78.9 (rises with temperature) | 10–35 °C | pinned moths, stroboscope † | [Wang 2024][wang24] |
| | | noctuid moth *Euxoa auxiliaris* mean 37.1 (range 23.0–49.9); 35.1 at 7 °C, 37.9 at 13 °C, 40.4 at 24 °C | 7–24 °C | tethered † | [Kennedy 2026][kenn26] |
| | | silkmoth *Antheraea polyphemus* about 10 | n/s | wind tunnel video † | [Wold 2024][wold24] |
| **Butterflies** | | *Pieris napi* 6, the lowest in a compilation of formulae | n/s | compilation | [Deakin 2010][deakin10] |
| **Beetles** | | red palm weevil 96.8 ± 0.67 (the only beetle value I verified) | 27 °C (room) | flight mill | [Ribak 2017][ribak17] |
| **Field clusters** (optical lidar, species not identified) | | beetle/dragonfly/damselfly/wasp group 90–189; moth/butterfly/crane fly group 23–49 | corrected to 20 °C | field | [Genoud 2021][gen21] |

**My conclusion**

- Typical ranges for Wing: female mosquitoes about **320–560 Hz**, male mosquitoes about
  **460–900 Hz**, flies, honeybees and bumblebees about **130–230 Hz**, hoverflies about **180 Hz**
  (wide spread), wasps and hornets about **100–150 Hz**, beetles at least down to **about 100 Hz**,
  moths and butterflies mostly **7–80 Hz**.
- The same species differs by 100 Hz or more between studies (*Ae. aegypti* females: 425 to about
  560). Temperature, method (tethered or free), colony and size all play in, so
  **frequency alone can narrow the choice but not name the species**: flies, bees, hoverflies and
  bumblebees overlap in 130–230 Hz.
- **Nothing reliable found** for: biting midges (*Culicoides*), parasitoid wasps, ladybirds and
  scarabs, aphids, *Ceratitis* fruit flies, *Anopheles stephensi/arabiensis*, hoverflies by species,
  and *Drosophila* from a primary source. The often-quoted "about 1,000 Hz for the smallest midge"
  goes back to a 1940s–50s study I could not open; [Hedenström 2014][hed14] only says "up to
  1,000 Hz" in general terms.

---

## 3. Temperature

**Source says**

| Insect | Change with temperature | Conditions | Source |
| --- | --- | --- | --- |
| *Aedes aegypti* ♀ | frequency = 293.71 + 8.24 × temperature (Hz, °C), significant; the abstract says 8–13 Hz per °C | free flight, 4 temperatures 18, 24, 28, 32 °C, individual females, microphone † | [Villarreal 2017][vill17] |
| 10 mosquito species | per °C, females: *Ae. albopictus* +12, *Cx. pipiens* +11, *Ae. japonicus* +5, *Ae. koreicus* +4 Hz; males of the same species from −15 to +11 (few males) | free flight, 20.5–31.5 °C but mean only 24.5 ± 2.0 °C | [Augustin 2026][aug26], Table 5 |
| Field insects, 5 groups by frequency, no species | +2.02 Hz/°C at 50 Hz up to +9.63 Hz/°C at 525 Hz | 302,093 transits, 10–38 °C † | [Saha 2024][saha24] |
| Field insects, groups by frequency | correction formula f_corr = f0 − (T0 − Tref) · 0.001189 · f0^1.561, reference 20 °C | −2.2 to 35.9 °C † | [Genoud 2021][gen21] |
| Diamondback moth | quadratic fit, rises with temperature then flattens above about 30 °C; R² = 0.4757 (explains under half the variation) | 10–35 °C; pinned moths † | [Wang 2024][wang24] |
| Noctuid moth | 35.1, 37.9, 40.4 Hz at 7, 13, 24 °C | tethered † | [Kennedy 2026][kenn26] |
| Honeybee | frequency and heat production **fall** when the air warms from 20 to 40 °C (the thorax is kept warm by the bee itself) | hovering, agitated or loaded flight | [Harrison 1996][harr96] (abstract); thorax-vs-air slope 0.39 in [Roberts and Harrison 1999][rob99] |
| Orchid bees | frequency relates to how far the thorax is above air temperature, not to the thorax temperature alone | hovering | [Borrell and Medeiros 2004][borr04] (abstract) |

**My conclusion**

- **Percent per degree** (my arithmetic from the numbers above): female mosquitoes about
  **1.1–3.4 % per °C** (Villarreal 8.24 Hz at roughly 500 Hz = 1.7 %; Augustin 12 Hz at 517 Hz = 2.3 %,
  11 Hz at 324 Hz = 3.4 %, 5 Hz at 338 Hz = 1.5 %, 4 Hz at 353 Hz = 1.1 %). The field fits in Saha
  go from about 4.0 % per °C at 50 Hz to about 1.8 % at 525 Hz. The moths come out around
  **0.8–1.8 % per °C**; the noctuid is about 0.3 Hz/°C, the diamondback moth about 1 Hz/°C near 20 °C.
- **Wing's simulator uses 1 % for every species.** That is a little low for mosquitoes (about
  2 % is a better centre), plausible for moths, and the opposite sign for honeybees, which keep
  their thorax warm themselves (abstracts only; I did not read those papers in full).
- **How certain:** the sign and rough size for female mosquitoes are consistent across several
  independent studies. The differences between species are large (a factor of 3 in the per-°C
  slope), and the field fits of Saha and Genoud disagree about whether the relative slope rises
  or falls with frequency. The scatter between single insects (±20–60 Hz) is worth several degrees
  (SD divided by 8–12 Hz/°C = about 2–7 °C), and *Ae. aegypti* females are reported anywhere from
  425 to about 560 Hz; part of that is temperature (18 to 32 °C), but studies at about 25 °C also
  differ (480 and 514 Hz). Nothing here was tested outside about 10–35 °C. Air temperature is what was
  measured for mosquitoes; for bees the body temperature matters and differs from the air.
- **A fly, one source:** the olive fruit fly (*Bactrocera oleae*) in the preprint of
  [Potamitis and Rigakis 2016][pr16], Fig. 8: mean fundamental about 140 Hz at 15 °C, 156 at 20 °C,
  187 at 25 °C, 203 at 30 °C and 215 at 35 °C (read by eye from the plot; the text says "almost
  linear"). That is about 3.8 Hz per °C, or about 2 % per °C. Temperature was raised 5 °C per day in a
  control room, with an hour of adapting; 15 °C has only 70 flights; ectotherm, so air temperature
  is a fair stand-in.
- **Nothing reliable found** for: housefly, blowfly, *Drosophila*, wasps and beetles as a slope per °C.
  I could not open the original studies (Unwin and Corbet 1984, Oertli 1989) that are usually cited
  for flies and beetles.

---

## 4. Hardware and signal strength

### 4.1 What others built

| Study | Light | Detector | Amplifier | Recorder | Notes |
| --- | --- | --- | --- | --- | --- |
| [Chen 2014][chen14] (Keogh group) | laser line | phototransistor array | custom board, values not given | Zoom H2 digital recorder, MP3, 6-hour files | "inexpensive"; 60 Hz mains hum in recordings |
| [Potamitis 2015][pot15] | 4 infrared LEDs (940 nm), steady | 10 photodiodes in parallel | op-amp stage, gain ×1/×10/×100 † | built-in 10-bit converter at 4 kHz, battery † | trap sensor for fruit flies |
| [Potamitis and Rigakis 2016][pr16] | infrared LEDs (860 nm) **switched on and off 455,000 times per second** | 22 photodiodes in parallel | OPA380 transimpedance amplifier, filter, demodulator, gain ×100 needed | 16-bit converter at 8 kHz | the sensor behind the Kaggle "Wingbeats" data; lamp interference rejected by the fast switching |
| [Rydhmer 2022][rydh22] | 808 and 980 nm LEDs, switched at about 80–119 kHz † | quadrant photodiode | transimpedance amplifiers † | 14-bit at 6 MHz, digital demodulation, 20 kHz output † | backscatter; SNR 28.6–32.3 dB at 25 cm for a 10 mm² target |
| [Rigakis 2019][rig19] | white/810/940 nm LED pulses † | photodiode behind a lens † | transimpedance amplifier with DC cancellation † | 24-bit converter at 8 kHz † | backscatter; SNR 30–35 dB |
| [KInsecta 2024][kins24] | 2 LEDs (940 nm) † | 12 photodiodes in parallel | transimpedance amplifier (TS971) | **a sound card (24 bit, 96 kHz)**, Raspberry Pi 4 † | high-pass at 8 Hz, DC from the insect body subtracted; **closest to Wing's chain, but amplifier gain and microphone-versus-line input are not stated** |

### 4.2 How big is the signal?

**Source says**

- Signal to noise: 30–35 dB ([Rigakis 2019][rig19]); 28.6–32.3 dB at 25 cm for a 10 mm² target, where
  SNR is the highest signal divided by the peak-to-peak noise ([Rydhmer 2022][rydh22]); and a clear
  burst far above background in [Chen 2014][chen14]. A helper's reading of Chen's Figure 5 puts the
  burst near ±0.45 against background near ±0.02 on a ±0.6 scale †, about 27 dB.
- Voltage levels in real units were hardly given in any source I read. One example is in
  [Saha 2024][saha24] Fig. 2a (about 1.55 V background, 20 mV body dip, 16 mV wing dips, read by
  eye, after unknown electronics). The other number is the design assumption in [Potamitis and Rigakis 2016][pr16]: a 1 V (peak to peak) sum from 22 diodes,
  an insect in front of one of them changing that diode by 30 %, giving 13 mV that must be amplified
  100 times before the converter.
- Every source that gave details put an amplifier of its own between detector and recorder.

**My conclusion**

- The published sensors reach an insect burst **roughly 25–35 dB above the background**, which is
  18 to 56 times the noise in amplitude. With a noise floor of 33 steps this would mean bursts of
  roughly **600–1,800 steps** (the exact number depends on how noise is counted, rms or
  peak-to-peak). A real insect that produces only a few dozen steps is far weaker than any
  published sensor.
- The wing beat is about **1 % of the total light** in the one design with a stated assumption
  (see 1.2). With photocurrents of a few µA the voltage on a few-kΩ load is then hundreds of µV or
  less (my arithmetic with assumed photocurrents, not a measurement).

### 4.3 Can the sensor go straight into a USB sound card's microphone input?

**Source says**

- The C-Media CM108 datasheet (an example of the chip family on your card; the exact chip in your
  card may differ, e.g. CM119): 16-bit converter, input range 0–2.88 V peak to peak, SNR 83.1 dB,
  microphone boost +20 dB, extra gain 0–22.5 dB in 16 steps, and a microphone bias pin of 4.5 V
  "with a small driving capability" ([CM108 datasheet][cm108], electrical characteristics and pin
  list). The datasheet text I could read gives **no bias resistor value and no input impedance**.
- A sound-card photogate review says the sound card's inputs take about 1 V rms, the microphone
  input may have a gain of about 10, and the microphone input supplies a bias voltage (the usual
  schematic has a series resistor, and a capacitor in the signal path †). It states that all
  photodetectors can be connected directly to the microphone input, but prefers the line input for
  photodiodes, and warns that high microphone gain with large steps in light gives decaying
  transients and clipping. A series resistor of about 2 kΩ protects against transients
  ([Gingl, Mingesz, Makra, Mellár 2011][gingl11]). Their examples are on/off light gates, **not
  insect wing beats**.
- Which contact carries the bias differs between sources: Gingl draws it on the tip; Wikipedia says some
  computers' mono microphone socket puts about 5 V on the ring ([Phone connector (audio)][wiki-phone]).
  The 4.5 V on the CM108's bias pin and the actual voltage at your jack are two different things.

**My conclusion**

- **Expect to need a preamplifier**, unless your sensor already has one. Reasons: every published
  insect sensor has its own amplifier; the card's smallest step is about 44 µV at the converter
  (2.88 V / 65,536) or about 4.4 µV at the jack with the +20 dB boost on (my arithmetic, assuming the
  2.88 V range is after the boost); and a 1 % light modulation on a small photodiode is of the same
  order as a few steps. The one thing that could change this is a sensor with its own gain stage.
- A plain wire from a bare photodiode or phototransistor is not impossible (Gingl says it can be
  done for light gates), but I found nobody who showed it for insects. Treat it as unproven.
- **Your noise floor.** The datasheet's SNR of 83 dB would be about 2 steps of noise. 33 steps is
  roughly 25 dB worse than the chip alone, so the noise you see probably comes from the analog
  input (gain setting, bias hiss, an open input picking up hum), not from the converter. The card
  is therefore not the limit; what it is fed is.
- **Wiring** (my suggestion, check with a meter): on a 3-pole mono microphone jack, signal goes to
  the tip and the common ground to the sleeve. Before connecting the sensor, measure the DC voltage
  on tip and ring against the sleeve with the sensor unplugged (Gingl suggests the same with a
  voltmeter). If the sensor has its own supply and a DC level, put a coupling capacitor (a few µF)
  in series with the tip so the card's bias does not fight the sensor and vice versa.
- **A cheap test that settles it**, no research needed: **fully cover the sensor with a piece of
  cardboard, then uncover it.** That is a 100 % change in light. If this does not move Wing's raw
  curve by far more than 33 steps (and by much more than the noise), a 1 % insect shadow cannot
  show up either, and the chain needs gain. If it moves hundreds or thousands of steps, the chain is
  sensitive enough and the next question is how much of that an insect can produce (try a thread
  or a pencil tip waved through the beam).
- **What the motor test already shows** (my arithmetic on two recordings from
  `data/soundcard/recordings/2026-12-23/`, `20261223-141202-439.wav` and `20261223-141249-318.wav`,
  opened read-only). Blades turning in the beam give a steady tone at about 64.5 Hz with overtones at
  about 129 and 194 Hz (the second about 0.4 and the third about 0.15–0.2 of the first), at about
  1,700 steps rms and up to about ±3,000 steps. So the chain carries large light changes without
  trouble. An insect that changes the light by about 1 % (section 1.2) while the blades change it by a
  fraction *M* would give roughly 1,700 × 0.01 / *M* steps rms: about 17 steps if the blades block all
  the light (*M* = 1) and about 57 if they block 30 %. I do not know *M*. Either way the insect would
  sit in the range of your noise floor (33 steps), which fits the "needs gain" reading above.

### 4.4 Known problems

- **Mains hum.** [Chen 2014][chen14] found 60 Hz noise in the recordings. Wing's README already
  expects a lamp-induced hump at 100 Hz (120 Hz in America), because a lamp on 50 Hz mains gets
  bright twice per cycle.
- **Lamp flicker and other light.** In [Potamitis and Rigakis 2016][pr16], the sensor placed 15 cm from
  a fluorescent lamp did not trigger because of the interference, even though it could detect a 1 mm object;
  the cure was to switch the LEDs on and off 455,000 times per second so only light at that
  rhythm counts, plus a filter before demodulation that suppresses low frequencies by 50 dB. [Kim 2021][kim21] used an
  infrared filter to keep visible light out.
- **Nothing reliable found** on vibration, wind or microphone-effect pickup in optical sensors
  (Chen's group says optical sensing is immune to wind and ambient sound †, which is a claim, not a test).

---

## 5. Public recordings

Nothing was downloaded; sizes and licences are as stated on the pages. **No dataset I found online
contains continuous raw recordings**: every one consists of clips cut out by a trigger or detector,
so none can test false triggers on empty noise. The only continuous one is the Keogh group's
unedited collection, which they send on a DVD or USB stick on request.

| Dataset | Optical? | Format and rate | Content | Size | Licence | Link |
| --- | --- | --- | --- | --- | --- | --- |
| **Wingbeats** (Potamitis, Kaggle) | yes, shadow, 22-photodiode sensor | WAV clips, 5,000 samples at 8 kHz (0.625 s) ([Fanioudakis 2018][fan18]); bit depth not stated | 279,566 clips, 6 mosquito species (*Ae. aegypti* 85,553; *Ae. albopictus* 20,231; *An. gambiae* 49,471; *An. arabiensis* 19,297; *Cx. pipiens* 30,415; *Cx. quinquefasciatus* 74,599), both sexes mixed per species, in cages at 26–27 °C | 2.81 GB, about 280,000 files | CC0 (public domain) | [Kaggle][kaggle] |
| **MosquitoSound** (copy of the above, MONSTER/UCR) | yes | resampled to 6 kHz, 3,750 points | the same clips | 18.3 GB | "Public Domain" in the table, licence "other" in the card | [UCR page][tsc-mosq], [Hugging Face][hf-mosq] |
| **InsectSound** (Chen/Keogh, UCR) | yes, infrared beam occlusion per the page | 600 points per clip at 6 kHz | 50,000 clips, 10 classes of 5,000 (*Ae. aegypti*, *Cx. quinquefasciatus*, *Cx. stigmatosoma*, *Cx. tarsalis*, male and female each, plus fruit flies and houseflies †); 25,000 train, 25,000 test | I did not see a size | no licence on the UCR page; "Public Domain" in the Hugging Face table | [UCR page][tsc-insectsound], [Hugging Face][hf-insectsound] |
| **InsectWingbeat** (UEA archive) | yes, but **power spectra only** (200 bands), not waveforms | spectra of 1 s segments | 10 classes of 5,000 | I did not see a size | no licence on the page | [UCR page][tsc-wingbeat] |
| **InsectWingbeatSound** (UCR 2018 archive) | yes, **spectra only** | 256 points per spectrum | 2,200 spectra (220 train, 1,980 test), 11 classes † | 6.5 MB | CC BY 4.0 (the Zenodo copy) | [Zenodo][zen-iwsound] |
| **FruitFlies** (Potamitis) | yes | 8 kHz, 5,000 points | 34,518 clips: *D. melanogaster* 6,064, *D. suzukii* 10,142, *Zaprionus* 18,312 | I did not see a size | no licence on the page | [UCR page][tsc-fruitfly] |
| **Aphids and beetles** (Hassall, Dye, Bell 2020, Rothamsted) | yes, photodiode array under a 15 L beaker | one CSV; 5,000 values per recording at 8 kHz, 16 bit, 0.625 s; species, time, mean temperature and humidity in the first 5 columns | 4,928 recordings, 8 species; the page notes "internal signal processing" inside the sensor | 88 MB | data CC BY 3.0, readme CC BY 4.0 | [Rothamsted][roth] |
| **Chen/Keogh raw collection** | yes | 6-hour MP3 files per the paper | the unedited collection | n/s | n/s | the group says it will ship a DVD or USB stick on request ([group page][chenCE]) |
| **Fruit fly recordings of Kalfas 2022** | yes | 8 kHz | n/s | n/s | data available from the authors on request ([Kalfas 2022][kalfas22]) | |
| **Lidar beehive data** (Zenodo) | backscatter lidar, not a photodiode shadow † | | labelled lidar images † | 28.7 GB | CC BY 4.0 | [Zenodo][lidar] |
| HumBugDB | **no, microphone** (acoustic) | | mosquito audio | 4.1 GB | CC BY 4.0 | [Zenodo][humbug] |

**Conflicts between pages (I checked, not resolved):**

- InsectSound's UCR page describes the clips as 10 ms segments at 6,000 Hz, but 600 points at
  6,000 Hz is 100 ms (my arithmetic), which is also the window length in [Chen 2014][chen14].
- The MosquitoSound page lists 139,883 + 139,883 training and test series, which adds to 279,766, but
  states 279,566 instances.
- MosquitoSound was resampled to 6 kHz with 3,750 points; the original is 8 kHz with 5,000 points
  ([Fanioudakis 2018][fan18]), the same 0.625 s.
- The Hugging Face InsectSound card contains text copied from the FruitFlies description. Trust the
  table, not the prose.
- InsectWingbeat's UCR page shows length 0 and 200 dimensions for a data set that the page describes
  as the power spectrum of a one-second segment.
- A 2019 paper describes the original InsectWingbeat as 50,000 one-second audio segments at 16 kHz,
  ten classes of four mosquito species by sex plus two other fly species, and uses the Kaggle
  Wingbeats data under the name "MosquitoWingbeat" ([Flynn and Bagnall 2019][flynn19]); the UCR pages
  I opened do not state the 16 kHz.
- On the leads I was given: the Kaggle "Wingbeats" set has **six** mosquito species, not ten; the
  ten-class sets are InsectSound and InsectWingbeat (Chen/Keogh). I found no ten-species Kaggle version.

**My conclusion: which is most useful for testing Wing's detection?**

1. **Kaggle "Wingbeats"** is the best waveform source: real shadow-sensor recordings, WAV at 8 kHz,
   CC0, huge, with mosquito species of both sexes. The paper says the body movement is visible below
   100 Hz in its recordings ([Fanioudakis 2018][fan18]), so the body shadow is still in the data. The
   filename carries gain, temperature and humidity per clip ([Kaggle discussion][kaggle-disc]). You
   would take a handful of files, not the 2.81 GB. I did not check whether the download needs a Kaggle login.
2. **Rothamsted aphids and beetles** is the best small first test: one 88 MB CSV with species,
   temperature and humidity in its first columns, CC BY, and weak, small insects (probably harder
   than mosquitoes; my guess). The page says its recordings went through "internal signal
   processing", so they are not raw sensor output.
3. All of these are pre-cut clips, so testing means **placing the clips into synthetic background
   noise** at known loudness and checking whether Wing finds and measures them. Real
   false-trigger behaviour can only be tested with your own sensor.

---

## 6. What this means for Wing

*Everything below is a suggestion. I changed no code and no setting.*

### 6.1 What the code does now

*The main session was editing `settings.py`, `detector.py` and `frequency.py` while I worked. The
lines below are from the files as they stood at about 14:50 on 2026-12-23 (`detector.py` last changed
14:44, `settings.py` 14:41, `frequency.py` 14:21, `simulator.py` 13:35); my test in 6.2 was re-run
against those versions.*

- [`settings.py`](../src/wing/settings.py): frequency range 50–1,200 Hz by default (lines 29–30; the
  lower limit can be set down to 2 Hz), threshold 0.05 of full scale (line 27; the minimum allowed is
  0.001, i.e. 33 steps), gain 0.1–100 (line 25), minimum duration 20 ms (line 33), minimum clarity 0.6
  (line 35), sample rate 44,100 (line 22), simulator noise 0.005 (line 43).
- [`detector.py`](../src/wing/detection/detector.py): the first search uses a band-pass filter from
  0.8 × 50 = 40 Hz to 1.25 × 1,200 = 1,500 Hz (lines 300–305); the level is the highest absolute value
  in each 10 ms slice (line 222); a passage ends after 80 ms below the threshold (line 34); the wing
  beat is measured in the loudest 300 ms (lines 36, 308–311). **New since my first look:** when the
  lowest wing beat is set below 50 Hz, a second search for slow wing beats runs next to it, waits
  longer between beats (1.25 of the slowest beats), measures the whole passage and wants at least 3
  beats (lines 14–18, 39–43, 283–297).
- [`frequency.py`](../src/wing/detection/frequency.py): finds the highest peak in the spectrum and
  also tries that frequency divided by 2, 3 and 4, in case the peak is an overtone (lines 10–14,
  43–53); it also removes slow movement and reports the lower of the two clarity values (lines 55–60).
- [`simulator.py`](../src/wing/audio/simulator.py): four species, moth 65 ± 5, housefly 180 ± 12,
  honeybee 230 ± 12, mosquito 450 ± 30 Hz (lines 25–30); one temperature slope of 1 % per °C for all of
  them (line 116); passages of 80–250 ms with a half-sine envelope (lines 90, 98); the 2nd overtone
  0.2–0.7 and the 3rd 0–0.3 of the fundamental, so the fundamental is always the loudest (line 92);
  noise 0.005 plus a quiet 100 Hz sine (lines 70–72); insect loudness 0.15–0.6 of full scale (line 97).

### 6.2 A test I ran on the detector (my own, not from a source)

I fed synthetic passages with the project's own `WingbeatDetector` (nothing in the project was
changed; the script lives in my scratch folder, no audio device and not the program on port 8000).
Each passage had a bell-shaped envelope and white background noise only. Re-run on 2026-12-23 at
about 14:50 against the versions listed in 6.1, once with the default lower limit of 50 Hz and once
with it set to 15 Hz; only the moth row differs between the two.

| Signal | Result |
| --- | --- |
| female mosquito 450 Hz, male 650 Hz, 100 ms | found at the right frequency, clarity 1.0 |
| fast crossing 40 ms at 450 Hz | found, clarity 0.98, duration read as 40 ms |
| housefly 200 Hz, honeybee 230 Hz | found, clarity 0.98–0.99 |
| moth 70 Hz, 150 ms | found, 70.1 Hz |
| **moth 40 Hz, 150 ms** | lower limit 50 Hz (default): **not found** (counted as ignored). Lower limit 15 Hz: found at 39.9 Hz, clarity 0.85, duration 140 ms |
| frequency drifting by 16 % and 30 % within the passage | found, clarity 0.98 and 0.95 |
| 2nd or 3rd overtone 1.5 times louder than the fundamental | found at the **correct fundamental** every time (450, 225, 230 Hz) |
| big slow body shadow, 3 times the wing amplitude | found, duration read as 110 ms instead of 100 |
| amplitude 4 times the noise, threshold 3 times the noise | found, clarity 0.97, but only the loudest 40 ms of the 100 ms passage counted |
| amplitude 2 times the noise, threshold 3 times the noise | **not found** |

The detector handles clean synthetic passages with plain background noise well. It is **not**
tested here against hum, clicks, or the real shape of the body shadow; the results come from
synthetic signals only, not from real recordings.

### 6.3 Suggested changes, each with its reason

**A. For the sensor (not code, but what matters most right now)**

1. **Do the cardboard test** from section 4.3 and look at the raw curve. *Reason:* published sensors
   deliver bursts roughly 25–35 dB above the noise, and no published insect sensor goes straight into
   a microphone input; this one test tells you whether the chain needs gain before anything else
   matters.
2. **If the cardboard test shows only a weak change, add a preamplifier** (a transimpedance stage of
   the kind in [Potamitis and Rigakis 2016][pr16] and [KInsecta 2024][kins24]) and keep the card's
   own gain low. *Reason:* all published designs have one.

**B. Detection settings and detector**

3. **Offer frequency presets**: for example "mosquitoes and flies" (about 100–1,200 Hz), "bees and
   wasps" (about 80–600 Hz) and "moths and large insects" (about 15–150 Hz). *Reason:* the groups
   span 7 to 900 Hz; most moths (7–80 Hz) fall below the default 50 Hz lower limit and my test lost a
   40 Hz moth with it (found once the limit was 15 Hz, thanks to the new slow search), while the
   published mosquito work drops everything below about 100 Hz because that is where the body shadow
   has power ([Potamitis and Rigakis 2016][pr16], [Fanioudakis 2018][fan18]). With the default 40 Hz
   filter edge, the 50–100 Hz part of the body shadow reaches the level and the frequency search.
   How much that matters with real signals is untested (so is the slow search with a body shadow
   or hum); real clips from Kaggle or Rothamsted would show it.
4. **Show the noise floor and the strongest recent burst in steps** on the Live page, and warn when
   the strongest burst is under about 10 times the noise floor. *Reason:* it makes the question
   "does the sensor work?" answerable at a glance.
5. **Show how precise one frequency can be** (about 10 Hz for 100 ms, 25 Hz for 40 ms) next to every
   passage, and rely on histograms over many passages. *Reason:* a short passage cannot give a
   sharper frequency ([Kirkeby 2021][kirk21]: 11.7 Hz at 85.6 ms), and published per-event
   scatter is ±2–50 Hz †.
6. **Keep the overtone division (÷2, ÷3, ÷4) and the 0.6 clarity limit**, and test both on real clips
   before changing them. *Reason:* the literature does not say how often an overtone wins in a
   shadow sensor, my test showed the logic gives the right answer when it does, and clarity stays
   high even for a 30 % frequency drift.
7. **Keep the 20 ms minimum duration and the 80 ms "has left" delay.** *Reason:* they fit fast
   crossings of 30–50 ms and typical passages of about 100 ms ([Potamitis 2015][pot15],
   [Genoud 2018][gen18]). No change needed.

**C. Simulator**

8. **Split mosquitoes into females and males.** *Aedes* females about 470 ± 40 Hz at 22 °C
   (Villarreal's equation gives 475; Genoud measured 425 at 18 °C), *Culex* females lower (about
   320–420), males about 650 ± 60 Hz (males 1.3–1.8 times faster; [Villarreal 2017][vill17],
   [Genoud 2018][gen18], [Augustin 2026][aug26]). *Reason:* today's single "mosquito" at 450 ± 30 Hz
   is neither sex.
9. **Give every species its own temperature slope.** About 2 % per °C for mosquitoes (range 1–3.4),
   about 1 % for moths, about 0 or slightly negative for honeybees, and leave flies at 1 % marked as a guess
   ([Villarreal 2017][vill17], [Augustin 2026][aug26], [Kennedy 2026][kenn26], [Harrison 1996][harr96]).
   *Reason:* one 1 % slope is a guess that is low for mosquitoes and wrong for bees. This
   matters for the Analysis page's temperature plot.
10. **Move the simulated moth to about 40 ± 8 Hz and add a second, faster small moth** at 60–80 Hz.
    *Reason:* the measured moths are 23–50 Hz (noctuid), 31–79 Hz (diamondback) and 6.7–81 Hz in
    general ([Kennedy 2026][kenn26], [Wang 2024][wang24], [Yu 2022][yu22]); 65 Hz is at the top.
11. **Add hoverflies and bumblebees at about 180 Hz**, and widen housefly and honeybee spread to
    about ±20 Hz (honeybee 231.5 ± 21.1 in [Herrera 2023][herr23]). *Reason:* several groups overlap in
    130–230 Hz in reality; the simulator's four neat groups make frequency look more decisive than it is.
12. **Add a slow body-shadow hump** (my assumption: about 1–5 times the wing amplitude, since no source
    gives the ratio; lasting the passage) and let the
    wing flicker ride on it. *Reason:* the shadow-sensor papers I read describe it
    ([Fanioudakis 2018][fan18], [Potamitis and Rigakis 2016][pr16]); the simulator has none, so the
    40 Hz filter edge is never tested.
13. **Make passages 30–300 ms (median about 100 ms) with a bell-shaped envelope and let the frequency
    drift by about ±5–10 % inside a passage.** *Reason:* [Potamitis 2015][pot15] (30–50 ms to 300 ms),
    [Genoud 2018][gen18] (mean 127 ms), and the 170–210 Hz drift in Potamitis' Fig. 2 (the caption
    does not say whether that is within one event or between events). The present 80–250 ms range is
    within what is published, so this is a refinement, not a correction.
14. **Let a small share of simulated passages have a louder 2nd overtone.** *Reason:* no source gives a
    percentage, so this is a **test case** for the ÷2 logic, not a realistic rate; backscatter sensors
    show it ([Kirkeby 2021][kirk21]) and two of the six shadow-sensor spectra I looked at do (see 1.3).
15. **Set the simulator's background to match the real card (about 0.001 of full scale) and give
    insects a signal-to-noise of 10–35 dB instead of a fixed loudness.** *Reason:* the simulator's
    noise (0.005 = 164 steps) is about five times higher than your real card's 33 steps, and its
    insects are 30–42 dB above that noise, at or above the top of the 25–35 dB the published sensors
    reach; a weak sensor will be at 10–20 dB.
16. **Make the lamp hum stronger and add overtones of 100 Hz, varying slowly.** *Reason:* mains hum
    and lamp interference are reported by [Chen 2014][chen14] and [Potamitis and Rigakis 2016][pr16];
    the simulator's hum is a single quiet sine (half the noise level), which is the easy case.

**D. Testing with real data**

17. **Build a test with real clips.** Take a few hundred files of Kaggle "Wingbeats" and some of
    the Rothamsted CSV, play each into synthetic noise at known SNR (resampling from 8 to 44.1 kHz),
    and measure how often Wing finds it, reads the right frequency and what clarity it reports.
    *Reason:* it checks the detection against real wing shapes without needing the box; its limits are
    that the clips are pre-cut, so false triggers still need your own sensor.

### 6.4 What I could not settle

- How often an overtone beats the fundamental in a **shadow** sensor like yours (no number anywhere).
- The real electrical size of an insect signal, in volts, for any published sensor.
- Which contact of your USB card's microphone jack carries the bias, and the bias resistor and input
  impedance of your chip (the CM108 datasheet text I could read does not give them).
- Frequencies and temperature slopes of common flies, fruit flies, wasps, beetles and hoverflies
  from primary sources.

---

## Sources

Tags: **✓** = I re-read the numbers used here against the text on 2026-12-23. **†** = read by a
research helper only; I did not re-read it, so treat the number as less certain. Pages that
refused automated readers (PubMed Central web pages, IEEE, JoVE, the journal pages of Oertli 1989) were
read through the Europe PMC full-text feed or not at all. The DOI link in each entry goes to the
publisher. **Link check on 2026-12-23, what I actually saw:** every link that is not a DOI (dataset
pages, arXiv, Zenodo, MDPI, PLOS, the PDFs, Wikipedia, the CM108 datasheet) answered with HTTP 200 or
206 to an automated request. Every DOI is registered at doi.org and points to the publisher's page for
that paper (I looked up the registered target of all 30). I opened the Nature page of Kirkeby 2021
through its DOI in a browser; the Oxford (Villarreal 2017) and Royal Society (Aldersley 2016) pages
answered my browser with a bot-protection page (HTTP 403), and I did not open the other publisher pages.
For those papers I read the text through the Europe PMC full-text feed or a PDF, not through the DOI link.

**Signal and sensors**

- [Chen, Why, Batista, Mafra-Neto, Keogh 2014, "Flying insect classification with inexpensive sensors"][chen14] ✓
- [Potamitis and Rigakis 2016, "Large aperture optoelectronic devices to record and time-stamp insects' wingbeats" (author preprint)][pr16] ✓. Published version: [IEEE Sensors Journal][pr16doi]
- [Potamitis, Rigakis, Fysarakis 2015, "Insect biometrics: optoacoustic signal processing…McPhail type traps"][pot15] ✓
- [Potamitis, Rigakis, Fysarakis 2014, "The electronic McPhail trap"][pot14] ✓
- [Fanioudakis, Geismar, Potamitis 2018, "Mosquito wingbeat analysis and classification using deep learning"][fan18] ✓
- [Genoud et al. 2018, "Optical remote sensing for monitoring flying mosquitoes…"][gen18] ✓ (Table 1, 127 ms, 18 ± 1 °C); other statements †
- [Genoud, Williams, Thomas 2021, "Continuous monitoring of aerial density and circadian rhythms of flying insects…"][gen21] ✓
- [Kirkeby et al. 2021, "Advances in automatic identification of flying insects using optical sensors and machine learning"][kirk21] ✓
- [Brydegaard 2015, "Towards quantitative optical cross sections in entomological laser radar"][bryd15] ✓
- [Rydhmer et al. 2022, "Automating insect monitoring using unsupervised near-infrared sensors"][rydh22] ✓ (SNR only); hardware †
- [Rigakis et al. 2019, "A multispectral backscattered light recorder of insects' wingbeats"][rig19] ✓ (SNR only); hardware †
- [KInsecta 2024 (arXiv 2404.18504)][kins24] ✓
- [Kim et al. 2021, "Infrared light sensors permit rapid recording of wingbeat frequency…"][kim21] ✓ (infrared filter; 21,825 files from 29 species)

**Wing beat frequencies and temperature**

- [Villarreal, Winokur, Harrington 2017][vill17] ✓
- [Augustin et al. 2026][aug26] ✓ (Tables 3 and 5)
- [Saha et al. 2024][saha24] ✓ (abstract and 302,093 transits)
- [Aldersley et al. 2016][ald16] ✓ · [Gesto et al. 2018][gesto18] ✓ (frequencies; temperature and method †) · [Su et al. 2020][su20] ✓ · [Montoya et al. 2021][mont21] ✓ · [Rajan et al. 2025][rajan25] ✓ (frequencies; temperature and method †)
- [Pinto et al. 2022 (blowflies)][pinto22] ✓ · [Chatzaki et al. 2023 (bumblebees)][chat23] ✓ · [Herrera et al. 2023 (hornets, bees)][herr23] ✓
- [Le Roy et al. 2025 (hoverflies)][leroy25] ✓ · [Yu et al. 2022 (migratory insects)][yu22] ✓ · [Wang et al. 2024 (diamondback moth)][wang24] ✓ (numbers; method †)
- [Kennedy et al. 2026 (noctuid moth)][kenn26] ✓ (numbers; method †) · [Wold et al. 2024 (silkmoths)][wold24] ✓ (about 10 Hz; method †) · [Ribak et al. 2017 (red palm weevil)][ribak17] ✓
- [Hedenström 2014][hed14] ✓ · [Deakin 2010][deakin10] ✓ · [Kalfas et al. 2022][kalfas22] ✓
- [Harrison et al. 1996 (honeybees)][harr96] ✓ abstract · [Roberts and Harrison 1999][rob99] ✓ abstract · [Borrell and Medeiros 2004][borr04] ✓ abstract

**Electronics**

- [C-Media CM108 datasheet v1.6][cm108] ✓ (input range, SNR, boost, bias pin)
- [Gingl et al. 2011, "Review of sound card photogates"][gingl11] ✓
- [Wikipedia, Phone connector (audio)][wiki-phone] ✓ (one sentence on the 5 V bias on the ring)

**Datasets**

- [Kaggle Wingbeats][kaggle] ✓ · [Kaggle discussion "WHAT, HOW, WHY"][kaggle-disc] ✓ (reached from the discussion list; opening the address cold gives a 404 page)
- [MosquitoSound][tsc-mosq] ✓ · [InsectSound][tsc-insectsound] ✓ · [InsectWingbeat][tsc-wingbeat] ✓ · [FruitFlies][tsc-fruitfly] ✓
- [Hugging Face MosquitoSound][hf-mosq] ✓ · [Hugging Face InsectSound][hf-insectsound] ✓
- [Flynn and Bagnall 2019, "Classifying flies based on reconstructed audio signals"][flynn19] ✓
- [Zenodo InsectWingbeatSound][zen-iwsound] ✓ · [Rothamsted aphids and beetles][roth] ✓ · [Keogh group data page][chenCE] ✓
- [Zenodo lidar beehive data][lidar] ✓ · [HumBugDB][humbug] ✓

[chen14]: https://arxiv.org/abs/1403.2654
[pr16]: https://zenodo.org/record/54661/files/IEEE_Systems4.pdf
[pr16doi]: https://doi.org/10.1109/JSEN.2016.2574762
[pot15]: https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0140474
[pot14]: https://doi.org/10.3390/s141222285
[fan18]: https://new.eurasip.org/Proceedings/Eusipco/Eusipco2018/papers/1570439278.pdf
[gen18]: https://doi.org/10.1007/s00340-018-6917-x
[gen21]: https://doi.org/10.1371/journal.pone.0260167
[kirk21]: https://doi.org/10.1038/s41598-021-81005-0
[bryd15]: https://doi.org/10.1371/journal.pone.0135231
[rydh22]: https://doi.org/10.1038/s41598-022-06439-6
[rig19]: https://www.mdpi.com/2079-9292/8/3/277
[kins24]: https://arxiv.org/html/2404.18504
[kim21]: https://doi.org/10.1038/s41598-021-89644-z
[vill17]: https://doi.org/10.1093/jme/tjx079
[aug26]: https://doi.org/10.1371/journal.pone.0343060
[saha24]: https://www.mdpi.com/2075-4450/15/5/342
[ald16]: https://doi.org/10.1098/rsif.2015.1007
[gesto18]: https://doi.org/10.1186/s13071-018-2695-x
[su20]: https://doi.org/10.1186/s13071-020-04382-x
[mont21]: https://doi.org/10.1590/0074-02760200497
[rajan25]: https://doi.org/10.1038/s41598-025-89608-7
[pinto22]: https://doi.org/10.3390/insects13090822
[chat23]: https://doi.org/10.3390/insects14080713
[herr23]: https://doi.org/10.1002/ps.7296
[leroy25]: https://doi.org/10.7554/elife.97839
[yu22]: https://doi.org/10.3390/insects13060520
[wang24]: https://doi.org/10.3390/insects15020138
[kenn26]: https://doi.org/10.1093/jisesa/ieaf080
[wold24]: https://doi.org/10.1098/rspb.2024.0317
[ribak17]: https://doi.org/10.1371/journal.pone.0186441
[hed14]: https://doi.org/10.1371/journal.pbio.1001822
[deakin10]: https://doi.org/10.1673/031.010.9601
[kalfas22]: https://doi.org/10.3389/fpls.2022.812506
[harr96]: https://doi.org/10.1126/science.274.5284.88
[rob99]: https://doi.org/10.1242/jeb.202.11.1523
[borr04]: https://doi.org/10.1242/jeb.01121
[cm108]: https://mikrocontroller.net/attachment/192639/CM108_DataSheet_v1.6.pdf
[gingl11]: https://arxiv.org/abs/1103.1760
[wiki-phone]: https://en.wikipedia.org/wiki/Phone_connector_(audio)
[kaggle]: https://www.kaggle.com/datasets/potamitis/wingbeats
[kaggle-disc]: https://www.kaggle.com/datasets/potamitis/wingbeats/discussion
[tsc-mosq]: https://www.timeseriesclassification.com/description.php?Dataset=MosquitoSound
[tsc-insectsound]: https://www.timeseriesclassification.com/description.php?Dataset=InsectSound
[tsc-wingbeat]: https://www.timeseriesclassification.com/description.php?Dataset=InsectWingbeat
[tsc-fruitfly]: https://www.timeseriesclassification.com/description.php?Dataset=FruitFlies
[hf-mosq]: https://huggingface.co/datasets/monster-monash/MosquitoSound
[hf-insectsound]: https://huggingface.co/datasets/monster-monash/InsectSound
[zen-iwsound]: https://zenodo.org/records/11197635
[roth]: https://repository.rothamsted.ac.uk/id/eprint/31128
[flynn19]: https://ueaeprints.uea.ac.uk/id/eprint/72160/1/Classifying_Flies_Based_on_Reconstructed_Audio_Signals_M._Flynn_et_al_REVIEWED.pdf
[chenCE]: http://www.cs.ucr.edu/~eamonn/CE/
[lidar]: https://zenodo.org/records/10055762
[humbug]: https://zenodo.org/records/4904800
