# Using a local Pokémon TCG dataset with this theme

You mentioned storing the Pokémon card database at `C:\TCGapi\pokemon-tcg-data`. Shopify themes cannot read directly from a local drive, so copy or export the data into the theme assets (or host it remotely) before the storefront can use it. Below is a simple workflow that keeps the data portable and easy to test.

## 1. Prepare the dataset
1. On the machine that has the data, export the fields you want to surface (e.g., card name, set, number, rarity, market price, front image URL) into a JSON file.
2. Use the sample format in `assets/pokemon-card-data.sample.json` as a template—an array of objects with predictable keys.
3. Keep image URLs absolute (e.g., a CDN or Shopify Files URL) so they can be rendered from the theme without additional processing.

## 2. Add the JSON to the theme for testing
- **Local preview:** Copy the JSON file into `assets/` (renaming it to something like `pokemon-card-data.json`) and run your local preview. Liquid can read the file with `asset_url` and `asset_img_url` filters.
- **Hosted option:** Upload the JSON to Shopify Files (Settings → Files) and reference the file’s URL from your Liquid or JavaScript code. This keeps deployment lean while allowing updates without a theme publish.

## 3. Mapping fields in Liquid/JS
When wiring the data into components, follow a consistent shape such as:

```json
{
  "id": "base1-4",
  "name": "Charizard",
  "set": "Base Set",
  "number": "4/102",
  "rarity": "Holo Rare",
  "price": 299.99,
  "image": "https://cdn.example.com/cards/base1-4.png"
}
```

Use these keys in snippets or sections to populate listing cards, price badges, and detail modals.

## 4. Tips for syncing from `C:\TCGapi\pokemon-tcg-data`
- If the source data is CSV, use a quick conversion (e.g., `python -m pandas` or an online converter) to align to the JSON structure above.
- Keep a small subset (10–20 cards) in the theme for fast previews; store the full dataset externally or behind an API.
- Version the JSON alongside theme changes so previews stay reproducible.

## 5. Sharing sample photos for testing
You can send card photos now to validate the recognition + listing flow before the Raspberry Pi hardware is online. Package them like this so the tests run smoothly:

- **Folder layout:**
  - `photos/raw/` → the unedited images straight from your phone or camera (one card per image if possible).
  - `photos/cropped/` → optional cropped/deskewed versions if you already trimmed backgrounds.
  - `photos/expected.json` → a manifest mapping filenames to the expected card IDs/names and any notes (see below).
- **Manifest format:**

  ```json
  [
    {
      "file": "charizard-front-01.jpg",
      "expected_id": "base1-4",
      "expected_name": "Charizard",
      "condition_note": "Light play; small edge wear"
    }
  ]
  ```

- **Angles and lighting:** include 2–3 shots per card: one flat, one angled, and one in lower light. This helps tune preprocessing (crop/deskew, denoise) without the Pi camera yet.
- **Upload method:** zip the `photos/` folder and share it. The recognition script can read the manifest to assert matches and produce listing-ready payloads using the JSON dataset.

## 6. Next steps
Once the Raspberry Pi capture pipeline produces card IDs, map those IDs to this JSON and generate listing payloads (titles, condition notes, and prices) directly in Liquid or client-side JavaScript. Use the sample photo manifest to regression-test new preprocessing changes.
