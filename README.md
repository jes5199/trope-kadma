# Trope Kadma


## Trope Kadma (public source)

Trope Kadma is a web work-alike of TropeTrainer 6, the Torah and haftarah cantillation trainer. It runs at
https://tropekadma.com. This repository is a nightly copy of the project's source tree; development happens elsewhere,
so a pull request here is read and ported by hand.

Licence: the project's own code and documentation are MIT (`LICENSE`). Third-party materials are not, and keep their own
terms: see `NOTICE.md` and `docs/THIRD-PARTY.md`.

### Running it

```bash
npm ci
TT_DATA_DIR=/path/to/tt-data npm run dev      # the dev server
TT_DATA_DIR=/path/to/tt-data npx vitest run tests/unit/edge-route.test.ts
npx tsc --noEmit
```

### Placeholders in paths

Comments, docs and some unset-environment defaults name these placeholders instead of a path on the developers' machine:

| Placeholder | What it is |
|---|---|
| `$TT_DATA_DIR` | The original program's content data (readings, encodings, prayers, tutorials, help). Not in this repository; set `TT_DATA_DIR` to it. |
| `$TT_DATA_2009_DIR` | Tefillah Trainer 2.1's 2009 data (optional; `TT_DATA_2009_DIR`). |
| `$TT_HANDOFF` | Captures recorded from the original app (screenshots, speak strings, audio) that are not committed. In code it is a literal relative path: tests that compare against the captures (e.g. `tests/unit/*-b60.test.ts`) fail without them; a symlink named `$TT_HANDOFF` in the repository root, pointing at a captures directory, satisfies them. |
| `$TT_SIBLING_DIR` | A checkout of the earlier research repository (`TT_SIBLING_DIR`); `tests/corpus/tropedef.test.ts` needs it. |

"owner request" in a comment marks a decision made by the project owner; "reference" (a reference batch, message or
capture) means an observation of the original program running.

### Deploying

`deploy/wrangler.jsonc` carries no account id: set `CLOUDFLARE_ACCOUNT_ID` (and `CLOUDFLARE_API_TOKEN`) in the
environment when running `wrangler deploy`.
