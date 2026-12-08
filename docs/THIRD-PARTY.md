# Third-party components shipped with the app

Each entry: what it is, where it comes from (the official source, checked there and not from a mirror), its version, its
licence and author, and where its licence text ships. Fonts are listed separately in `public/fonts/LICENSES/README.txt`.

## TimGM6mb: the General MIDI sound set (tt-39d)

- **File:** `public/soundfont/TimGM6mb.sf2`, served at `/soundfont/TimGM6mb.sf2`. **Unmodified.**
  5,969,788 bytes (5.7 MiB; 5.3 MiB gzipped), sha256 `c5378b62028c920cb11e4803327983fee2f2cdff5dc89c708e39da417e51c854`.
- **What:** a SoundFont 2 bank with all 128 General MIDI melodic programs (bank 0) and 8 drum kits; 136 presets.
- **Authors:** Tim Brechbill (2004, https://www.timbrechbill.com), with David Bolton's 2010 fix (Alto Sax).
- **Version / source:** the MuseScore commit that Debian names as its upstream,
  https://github.com/musescore/musescore-old/commit/90c33ef9d87b3f5ff92efd3b07d89eb455fb1fef
  (`mscore/share/sound/TimGM6mb.sf2`, 2010-08-22, "Fix SoundFont (missing E in Alto Sax)"). The file was downloaded from
  that commit; it is byte-identical to the one in Debian's `timgm6mb-soundfont_1.3.orig.tar.gz` (same sha256).
- **Licence:** **GPL-2** (GNU General Public License version 2). Source: Debian's copyright file,
  https://metadata.ftp-master.debian.org/changelogs/main/t/timgm6mb-soundfont/stable_copyright, which also quotes the
  author on the samples (https://musescore.org/en/node/1463#comment-9168): "I created some of the samples myself and all
  others are either public domain or fall under the terms of the GNU General Public License."
- **Licence text shipped:** `public/soundfont/LICENSE-TimGM6mb.txt` (the notice above plus the GPL-2 text from
  https://www.gnu.org/licenses/old-licenses/gpl-2.0.txt), served beside the bank.
- **GPL obligations:** the bank is shipped unmodified, and the SF2 file is itself its preferred form for modification,
  so shipping it is shipping its source. If it is ever converted (an Ogg-compressed SF3, a subset), keep the SF2 on offer
  too (GPL-2 section 3).
- **Why this set** (candidates weighed 2026-12-04, from their official sources):
  - TimGM6mb, 5.7 MiB, GPL-2: **picked**. All 128 GM programs and drum kits present. A render of programs 0, 19,
    40, 56 and 73 at MIDI 55, 61, 67, 73, 79 and 85 (velocity 72, 0.8 s held, spessasynth_core in Node) was clean:
    no clipped or non-finite sample, peaks 0.031–0.064, held RMS 0.008–0.036, and every note's fundamental within
    1.1% of its equal-tempered pitch. The church organ's upper notes have a strong sub-octave rank, as an organ preset
    does. Details: docs/OBSERVED.md, R-INSTR.
  - GeneralUser GS 2.0.3 (S. Christian Collins, https://github.com/mrbumpy409/GeneralUser-GS), 30.8 MiB: rejected for
    size. It is 5.4 times larger, and the same render was also clean (no clips, peaks 0.044–0.077), so it offers no
    measurable gain here. Its own licence ("GeneralUser GS License v2.0") is permissive (use, modify and redistribute,
    also in software), but it is a custom licence that is not on the FSF's list, so its GPL compatibility is not formally
    established.
  - FluidR3_GM (about 140 MB, MIT): too big.
  - SF3 builds: neither set's official source publishes one (the GeneralUser GS repository holds only the SF2; TimGM6mb's
    upstream is the SF2 in the MuseScore commit). Making our own SF3 of TimGM6mb would be a modified GPL work (lossy Ogg
    samples), which would also have to offer the SF2.

## spessasynth_lib: the SoundFont player (tt-39d)

- **Packages (npm, the official registry):** `spessasynth_lib` 4.4.12 (https://github.com/spessasus/spessasynth_lib),
  which depends on `spessasynth_core` 4.4.15 (https://github.com/spessasus/spessasynth_core) and on `stb-vorbis` 0.0.8
  (https://github.com/spessasus/stb-vorbis, an Ogg Vorbis decoder for SF3 banks) and `fflate` 0.8.3 (zip/deflate).
- **Authors:** spessasus (https://github.com/spessasus) for spessasynth_lib, spessasynth_core and stb-vorbis; fflate:
  Arjun Barrett. stb-vorbis compiles Sean Barrett's stb_vorbis (https://github.com/nothings/stb: MIT or public domain).
- **Licences:** spessasynth_lib, spessasynth_core and stb-vorbis are **Apache-2.0** (their npm `license` fields and LICENSE
  files). fflate is **MIT**.
- **Licence text shipped:** `public/soundfont/LICENSE-spessasynth.txt` (the Apache-2.0 text from spessasynth_lib's
  package, plus fflate's MIT notice).
- **How it is used:** loaded only when the accompaniment is wanted (a dynamic import, and the AudioWorklet processor
  fetched by URL), never at page load. See docs/OBSERVED.md R-INSTR for the bundle and memory figures.
- **Compatibility note:** Apache-2.0 is compatible with GPL-3 but not with GPL-2-only. The GPL-2 sound bank is a data
  file that the player reads at run time; it is not combined with the player's code into one program, so the two are
  shipped side by side as an aggregate, each under its own licence.

## Versification tables: the Copenhagen Alliance standard mappings (tt-ri6s.14)

- **File:** `src/core/versification.ts`, generated by `scripts/gen-versification.py` (do not edit by hand). It is compiled
  into the reader's bundle (the go-to box, `src/mobile/refparse.ts`).
- **What:** verses per chapter of the 39 books of the Tanakh in Masoretic (BHS, "org") and English-Bible ("eng")
  numbering, and eng.json's English -> Masoretic verse mappings for those books (Malachi 4:1 = 3:19 …).
- **Source:** https://github.com/Copenhagen-Alliance/versification-specification, commit
  `56c093e007f531a874bd1a5e1af1913160ac42a8` (2020-04-02, the last change to both files),
  `versification-mappings/standard-mappings/org.json` (sha256 `3b8e065f…2e9cac7`) and `eng.json` (sha256
  `5162023f…82e81338`); full hashes in the generator's header. Paratext's standard mappings, by Neil Rees and
  Reinier de Blois (the repository's standard-mappings/README.md).
- **Licence:** the repository's data is **CC BY-SA 4.0** (its LICENSE.md; code there is Apache-2.0, none is used).
  **Changes:** OT books only, keyed by our book ids, Psalm-title (verse 0) mappings dropped. The generated file is
  CC BY-SA 4.0 too (ShareAlike), and its header carries the attribution. A public build must credit it (an About/credits
  line naming the source and licence); that line is not written yet.
