import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

/** Copies directory `from` to `to`, every file and folder name lower-cased (the client asks for the tutorials by their
 *  lower-case names; a static host is case-sensitive). Two names that fold together are an error. */
export function copyLowercased(from: string, to: string, keep: (name: string) => boolean = () => true) {
  fs.mkdirSync(to, { recursive: true });
  const seen = new Set<string>();
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const low = e.name.toLowerCase();
    if (seen.has(low)) throw new Error(`${from}: two entries fold to "${low}"`);
    seen.add(low);
    if (!keep(e.name)) continue;
    const src = path.join(from, e.name), dst = path.join(to, low);
    const dir = e.isDirectory() || (e.isSymbolicLink() && fs.statSync(src).isDirectory());
    if (dir) copyLowercased(src, dst, keep);
    else fs.copyFileSync(src, dst);
  }
}

/** Build only: copies what the app fetches at run time into dist, so the build is self-contained static files
 *  (the dev server serves these through contentPlugin / dectalkDevPlugin instead):
 *  /content/readings.jsonl, /content/encodings/* (sedrot, tropenames, tropedefs, training.xml),
 *  /content/tutorials/* (the Tutor's pages and exercise lines, under lower-case names; the app fetches the pages as
 *  text and sanitises them), /content/help/* (M10: the user guide's pages, images, uhtoc.xml and uhindex.xml, lower-cased
 *  the same way), /content/media/{intro.mas,tutor-icons/*.bmp,controls/*.bmp} (the Tutor icon, its controls and the spoken introduction,
 *  src/ui/media.ts), /content/services.json and /content/prayers/* (tt-co6, lower-cased) and /vendor/dectalk/US002.ttt (the original DECtalk engine, run by the in-browser x86 interpreter).
 *  PRIVATE: dist must not be hosted publicly. */
export function staticAssetsPlugin(dataDir: string, repoRoot: string, data2009Dir?: string): Plugin {
  let outDir = 'dist';
  return {
    name: 'tt-static-assets',
    apply: 'build',
    configResolved(c) { outDir = path.resolve(c.root, c.build.outDir); },
    closeBundle() { copyStaticAssets(dataDir, repoRoot, outDir, data2009Dir); },
  };
}

export function copyStaticAssets(dataDir: string, repoRoot: string, outDir: string, data2009Dir?: string) {
  const copy = (from: string, to: string) => {
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.cpSync(from, to, { recursive: true, dereference: true });
  };
  copy(path.join(dataDir, 'readings.jsonl'), path.join(outDir, 'content/readings.jsonl'));
  copy(path.join(dataDir, 'encodings'), path.join(outDir, 'content/encodings'));
  copyLowercased(path.join(dataDir, 'tutorials'), path.join(outDir, 'content/tutorials'));
  copyLowercased(path.join(dataDir, 'help'), path.join(outDir, 'content/help'));
  copy(path.join(repoRoot, 'vendor/dectalk/US002.ttt'), path.join(outDir, 'vendor/dectalk/US002.ttt'));
  // M8 media (tt-34f, src/ui/media.ts): the Tutor icons and the spoken introduction, lower-cased as the client asks.
  // Only these: media/'s README, checksums and our spectrogram are not served.
  // TutorialNote*.bmp: never opened by the original (reference msg 50739), not shipped.
  copyLowercased(path.join(dataDir, 'media/tutor-icons'), path.join(outDir, 'content/media/tutor-icons'), (n) => !/^tutorialnote/i.test(n));
  // The Tutor's control bitmaps (src/ui/tutor/controls.ts, bead tt-drx): the .bmp files only, not the checksums.
  copyLowercased(path.join(dataDir, 'media/controls'), path.join(outDir, 'content/media/controls'), (n) => /\.bmp$/i.test(n));
  copy(path.join(dataDir, 'media/Intro.mas'), path.join(outDir, 'content/media/intro.mas'));
  // Prayers mode (tt-co6, src/ui/prayers/data.ts): services.json and the 1,940 prayer files (86 MB), lower-cased as the
  // client asks (services.json's references differ from the files in case: core/prayers/catalog.ts fileKey).
  copy(path.join(dataDir, 'services.json'), path.join(outDir, 'content/services.json'));
  copyLowercased(path.join(dataDir, 'prayers'), path.join(outDir, 'content/prayers'));
  // Tefillah Trainer 2.1's 2009 data, when present (src/core/prayers/edition2009.ts): its services.json, the list of its
  // 47 prayers not in the 2014 copy, and only those files, lower-cased, under content/tftr2009.
  if (data2009Dir && fs.existsSync(path.join(data2009Dir, 'only-in-2009.txt'))) {
    const only = new Set(fs.readFileSync(path.join(data2009Dir, 'only-in-2009.txt'), 'utf8').split(/\r?\n/).map((l) => l.trim().toLowerCase()).filter(Boolean));
    copy(path.join(data2009Dir, 'services.json'), path.join(outDir, 'content/tftr2009/services.json'));
    copy(path.join(data2009Dir, 'only-in-2009.txt'), path.join(outDir, 'content/tftr2009/only-in-2009.txt'));
    copyLowercased(path.join(data2009Dir, 'prayers'), path.join(outDir, 'content/tftr2009/prayers'), (n) => only.has(n.toLowerCase()));
  }
}
