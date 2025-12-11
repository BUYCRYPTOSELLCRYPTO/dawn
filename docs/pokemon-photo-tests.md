# Running recognition tests with the provided Pokémon photos

If you just want to drop a folder of photos/results in and get reviewable listings (no renaming or manifest editing), use the
"one-folder" command below. Keep the detailed steps that follow only if you prefer to supply specific filenames/notes.

## Zero-effort run (one folder, no manifest)
If everything for a batch lives in a single folder, this command resolves the inputs/outputs for you—just swap `<YOUR_FOLDER>`
and your card data path:

```powershell
node ".\\scripts\\pokemon-listing-generator.js" `
  --dir "C:\\TCGapi\\pokemon-tcg-data\\Card Images" `  # or your folder with recognizer-output.json
  --card-data "C:\\TCGapi\\pokemon-tcg-data\\cards.json"
```

What happens automatically when `--dir` is provided:

- Reads recognizer results from `<dir>\\recognizer-output.json`.
- If `<dir>\\photo-manifest.json` exists, copies any notes into the listings; if it does not exist, listings still generate.
- Writes output to `<dir>\\listings.pending.json`.

Drop your photos anywhere the recognizer expects, export `recognizer-output.json` into that same folder, run the command, and
open `listings.pending.json` for review. No renaming or manifest editing is required for the listings to build.

## Prefer manual filenames/notes? (optional)
If you want curated filenames and optional per-photo notes for regression testing, keep using the structured flow below.

## 1) Save the photos with consistent names
Place the raw images in `photos/raw/` (or your equivalent input folder) and name them. If you are keeping everything on Windows
in `C:\\TCGapi\\pokemon-tcg-data\\Card Images`, use that folder for the files below:

- `flareon-front-user-01.jpg`
- `stufful-holo-user-01.jpg`
- `slakoth-holo-user-01.jpg`

If you produce cropped/deskewed versions, keep the same basename in `photos/cropped/`.

## 2) Add expected labels to the manifest (optional)
Append these entries to `photos/expected.json` (or copy `assets/pokemon-photo-expected.sample.json` and edit it). Skip this step
entirely if you just want listings without manual notes:

```json
[
  {
    "file": "flareon-front-user-01.jpg",
    "expected_name": "Flareon",
    "expected_number": null,
    "expected_set": null,
    "note": "Flat shot in sleeve; update set/number after matching to your dataset"
  },
  {
    "file": "stufful-holo-user-01.jpg",
    "expected_name": "Stufful",
    "expected_number": "SI 047/181",
    "expected_set": "Mega Evolutions",
    "note": "Special Illustration (full art) from Mega Evolutions; holo with background stand for glare/clutter testing"
  },
  {
    "file": "slakoth-holo-user-01.jpg",
    "expected_name": "Slakoth",
    "expected_number": "SI 083/182",
    "expected_set": "Surging Sparks (Scarlet & Violet)",
    "note": "Special Illustration (full art) from Surging Sparks; diagonal holo glare for deskew/denoise and holo handling"
  }
]
```

- Set `expected_id` once you confirm the card IDs from your dataset (e.g., `sv-ss-si-083`).
- If your dataset uses different set/number values, update those fields to stay in sync; the samples above reflect the Mega Evolutions and Surging Sparks entries you shared.

## 3) Run the recognizer
1. Point the script at the `photos/raw/` folder and your manifest.
2. Capture the recognizer output (IDs/names/scores) and compare to the manifest values.
3. If the model supports overlays, save the annotated images to check crop/deskew results on the holo glare areas (Stufful and Slakoth).

## 4) Generate listing payloads
Once IDs match, map them to your card data JSON (e.g., `assets/pokemon-card-data.sample.json` format) to produce listing-ready fields:

- Title ("{name} #{number} – {set}")
- Condition notes (include sleeve/stand info from the manifest)
- Price (pulled from your dataset)
- Image URL (your CDN/Shopify Files link, or the captured photo URL)

This flow exercises recognition, dataset lookup, and listing formatting using the photos you already have, so the Pi camera can drop in later without changing the downstream logic.

## 5) Auto-generate listing drafts after each recognition run
Wire the recognition output straight into a listing review queue so every batch of photos yields listings you can approve and publish.

1. Run the generator with your latest recognition results. Here’s the exact PowerShell command to **copy/paste** (we are not
   running it for you here):

   ```powershell
   node scripts/pokemon-listing-generator.js `
     --results "C:\\path\\to\\your\\recognizer-output.json" `
     --card-data "C:\\path\\to\\your\\card-dataset.json" `
     --expected "C:\\path\\to\\your\\photo-manifest.json" `
     --out "C:\\path\\to\\tmp\\listings.pending.json"
   ```

   What to swap in:
   - `--results` → the recognizer output from *your* run, e.g., `C:\\photos\\results-from-pi.json`.
   - `--card-data` → your full card dataset (same shape as the sample), e.g., `C:\\pokemon\\pokemon-card-data.json`.
   - `--expected` (optional) → your photo manifest if you want notes/expected IDs copied into the listing drafts; leave the line
     out entirely if you don’t have one yet.
   - `--out` → where you want the pending listings written; the folder will be created if missing.

   For your Windows setup where all photos live in `C:\\TCGapi\\pokemon-tcg-data\\Card Images` (alongside your database in `C:\\TCGapi\\pokemon-tcg-data`), you can run it end-to-end like this (adjust filenames to your actual JSON exports):

   ```powershell
   # 1) CD into the repo where scripts/pokemon-listing-generator.js lives
   Set-Location "C:\\path\\to\\your\\cloned\\repo"  # e.g., C:\\Users\\you\\dawn

   # 2) Run the generator with your Windows paths
   node ".\\scripts\\pokemon-listing-generator.js" `
     --results "C:\\TCGapi\\pokemon-tcg-data\\Card Images\\recognizer-output.json" `
     --card-data "C:\\TCGapi\\pokemon-tcg-data\\cards.json" `
     --expected "C:\\TCGapi\\pokemon-tcg-data\\Card Images\\photo-manifest.json" `
     --out "C:\\TCGapi\\pokemon-tcg-data\\Card Images\\listings.pending.json"
   ```

   Prefer Bash/macOS/Linux paths? Swap the backticks for backslashes and use forward slashes instead, for example:

   ```bash
   node scripts/pokemon-listing-generator.js \
     --results photos/results-from-pi.json \
     --card-data assets/pokemon-card-data.json \
     --out tmp/listings.pending.json
   ```

   **If you see `Cannot find module '...\\scripts\\pokemon-listing-generator.js'`:** run `pwd`/`Get-Location` to confirm you are
   inside the repo folder that contains `scripts/pokemon-listing-generator.js`, or point Node to the absolute path of that file, for example:

   ```powershell
   node "C:\\Users\\you\\dawn\\scripts\\pokemon-listing-generator.js" `
     --results "C:\\TCGapi\\pokemon-tcg-data\\Card Images\\recognizer-output.json" `
     --card-data "C:\\TCGapi\\pokemon-tcg-data\\cards.json" `
     --expected "C:\\TCGapi\\pokemon-tcg-data\\Card Images\\photo-manifest.json" `
     --out "C:\\TCGapi\\pokemon-tcg-data\\Card Images\\listings.pending.json"
   ```

2. Open `tmp/listings.pending.json` to review titles, set/number, rarity, price, and condition notes for each photo. Every record is marked `"status": "pending_review"` so you can gatekeep before publishing.

3. Feed the `listings.pending.json` into your Shopify bulk uploader or a small admin UI to approve/publish.

The script cross-references detected IDs/names against `assets/pokemon-card-data.sample.json` so you always get a ready-to-list payload, even before the Raspberry Pi capture flow is plugged in.
