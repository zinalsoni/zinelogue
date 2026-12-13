# Zinelogue website

A one-page showcase site. Photos are picked up automatically from folders, and all the text lives in one file.

## Add a photo

1. Save the photo as JPG or PNG (iPhone HEIC files won't work, export as JPG first).
2. Name it the way it should read on the site: `romantic-red.jpg` shows up as "Romantic Red".
3. Drop it into the right folder inside `photos/`:

   ```
   photos/
     bouquets/
     keychains/
     diyas/
     torans/
     festive/
   ```

That's it. The site resizes and compresses it for you, so full-size phone photos are fine.

- **Order:** photos sort by filename. Put a number in front to control it: `01-romantic-red.jpg`, `02-...`. The number is not shown.
- **Remove a photo:** delete the file.
- **New category:** make a new folder in `photos/` and put photos in it. It appears as a new filter button. To give it a nicer name and a description, add it to `categories` in `content/site.json`.

## Add a price

Put the price at the end of the photo's file name, after an underscore:

- `pink-lilies_499.jpg` shows ₹499
- `pink-lilies_from499.jpg` shows "From ₹499", for pieces whose price depends on size or colours

A photo with no price shows "Price on request". The bag adds the prices up and puts the total in the order message. To change a price, rename the file.

## Change the text

Everything written on the site (headline, about, order steps, Instagram handle) is in `content/site.json`. Edit the words between the quotes and save.

The three big photos at the top are listed under `hero.photos` as `folder/filename` without the extension.

## The bag and orders

Visitors add pieces to a bag, then the site writes the order as a message. There is no payment on the site.

- Instagram cannot open a chat with a message already typed, so the order is copied and the visitor pastes it into your chat.
- If you also take orders on WhatsApp, put your number with country code in `whatsapp` in `content/site.json` (for example `"919812345678"`). A WhatsApp button then appears in the bag, and it opens with the order already typed.

## Preview on your computer

```bash
npm install
npm run dev
```

Then open http://localhost:4321. Changes show up as you save.

## Colours and fonts

Brand colours are at the top of `src/styles/global.css`. The page layout is `src/pages/index.astro`.

Each category gets its own soft colour (pink, yellow, lilac, peach, mint, then it repeats). Those are the `tints` list near the top of `src/pages/index.astro`.

## Publishing

Once the site is connected to GitHub and a host (Cloudflare Pages is the plan), every change pushed to GitHub goes live in about a minute. You can even add photos from your phone: open the `photos/` folder on github.com, tap "Add file", then "Upload files".

Host settings: build command `npm run build`, output folder `dist`.
