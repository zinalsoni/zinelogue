# Zinelogue website

The website for Zinelogue: a single page that shows the collection, lets visitors fill a bag, and sends the order to WhatsApp or Instagram.

There is no database, no login and no payment system. The site is built from two things you edit:

- **`photos/`** holds the pictures. The folder and file names decide the category, the title, the order and the price.
- **`content/site.json`** holds every word on the site, plus the WhatsApp number and Instagram handle.

## Run it on your computer

You need [Node.js](https://nodejs.org) version 22.23.4 or newer (24 is what the site was built with) and Git.

```bash
git clone https://github.com/zinalsoni/zinelogue.git
```

```bash
cd zinelogue
```

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:4321. The page updates as you save files. Press `Ctrl + C` in the terminal to stop it.

To see it on your phone, connect the phone to the same Wi-Fi and run this instead. It prints a "Network" address to open on the phone.

```bash
npm run dev -- --host
```

To check the site builds the way the host will build it:

```bash
npm run build
```

The finished site lands in `dist/`. `npm run preview` serves that folder so you can look at it.

## Photos

### Where they go

Each folder inside `photos/` is one category on the site:

```
photos/
  bouquets/
  keychains/
  diyas/
  torans/
  festive/
```

Save the photo as JPG, PNG or WebP and drop it into its category folder. iPhone HEIC files do not work, so export as JPG first. Full-size phone photos are fine: the site resizes and compresses them.

### Naming

The file name is what visitors read.

| File name | Shows on the site as |
| --- | --- |
| `romantic-red.jpg` | Romantic Red, price on request |
| `03-romantic-red.jpg` | Romantic Red, placed third in its category |
| `03-romantic-red_499.jpg` | Romantic Red, ₹499 |
| `03-romantic-red_from499.jpg` | Romantic Red, From ₹499 |

- Use small letters and hyphens between words. No spaces.
- **Order:** the number in front sorts the pieces inside a category. It is never shown.
- **Price:** an underscore and the amount at the very end of the name. Use `_from499` when the price depends on size or colours. With no price, the piece shows "Price on request".
- **Change a price:** rename the file.
- **Remove a piece:** delete the file.

### Several photos of one piece

Make a folder with the piece's name and put its photos inside. The folder name follows the same rules as a file name, price included.

```
photos/bouquets/04-pink-lilies-and-tulips_1799/
  1.jpg
  2.jpg
  3.jpg
```

`1.jpg` is the photo shown in the collection. The others appear when someone opens the piece. The names inside the folder only set the order.

### A new category

Make a new folder inside `photos/` and put photos in it. It appears on the site by itself, after the existing ones. To give it a proper title and a line of description, or to move it up, add it to `categories` in `content/site.json`.

## Words and settings

Everything is in `content/site.json`. Change the text between the quotes and save. Keep the quotes and commas as they are.

| Key | What it controls |
| --- | --- |
| `whatsapp` | The number orders go to, with country code and no `+` or spaces, like `917874481530` |
| `instagram` | The Instagram handle, without the `@` |
| `currency` | The symbol in front of prices |
| `announcement`, `ticker` | The thin bar at the top and the moving line under the first screen |
| `hero` | The opening headline and text. `hero.photos` lists the three photos at the top |
| `trending` | The "Trending now" block. `trending.pieces` lists up to five pieces, the first one shown large |
| `categories` | The title and description of each category, in the order they appear |
| `about`, `perks`, `order`, `faq`, `support`, `closing` | The remaining sections, in page order |

`hero.photos` and `trending.pieces` point at pieces as `category/name`, with the number but without the price or `.jpg`:

```
"bouquets/01-colourful-bliss"
```

Adding or changing a price does not break these. Renaming the piece or changing its number does, so update the entry too. A piece that cannot be found is skipped, and the Trending block hides itself when fewer than three are found.

## How ordering works

Visitors add pieces to the bag, type their name, and press the WhatsApp button. WhatsApp opens with the whole order already written, including prices and the estimated total, ready to send to the number in `whatsapp`. Price and delivery are then agreed in the chat.

Instagram does not allow a ready-typed message, so that button copies the order and opens the chat for the visitor to paste it.

## Sample prices

`content/sample-prices.json` holds made-up prices so the layout can be judged before real prices exist. They show only while running `npm run dev`. The published site never uses them, and a real price in a file name always wins. Once every piece has a real price, empty the file down to `{}`.

## Publishing

The host needs two settings: build command `npm run build`, output folder `dist`. Once the repository is connected to a host, every change pushed to GitHub is published by itself a minute or two later.

Photos can also be added without a computer: open the right folder in `photos/` on github.com, choose "Add file", then "Upload files".

## Where things live

```
photos/                 the pictures, one folder per category
content/site.json       all text and settings
content/sample-prices.json   preview-only prices
src/pages/index.astro   the page layout
src/styles/global.css   colours, fonts and spacing (brand colours are at the top)
src/scripts/shop.js     the bag, the photo viewer and the order message
src/lib/photos.js       reads the photos folder
public/                 favicon and the link-preview image
```
