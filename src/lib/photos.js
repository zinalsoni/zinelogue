import { getImage } from 'astro:assets';
import site from '../../content/site.json';
import samplePrices from '../../content/sample-prices.json';

// A piece is either one image in a category folder:
//   photos/bouquets/pink-lilies_499.jpg
// or a folder of images, when there are several photos of the same piece:
//   photos/bouquets/pink-lilies_499/1.jpg, 2.jpg, 3.jpg
const files = import.meta.glob(
  ['/photos/*/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}', '/photos/*/*/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}'],
  { eager: true, import: 'default' },
);

const titleCase = (s) =>
  s
    .replace(/^\d+[-_ ]*/, '')
    .replace(/[-_]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());

const byName = ([a], [b]) => a.localeCompare(b, 'en', { numeric: true });

export async function loadPhotos() {
  const known = site.categories.map((c) => c.folder);
  const groups = new Map();

  for (const [path, image] of Object.entries(files).sort(byName)) {
    const parts = path.split('/').slice(2);
    const folder = parts[0];
    const raw = parts.length === 3 ? parts[1] : parts[1].replace(/\.[^.]+$/, '');
    // The price sits at the end of the name: "pink-lilies_499" or "pink-lilies_from499".
    const [, name, from, amount] = raw.match(/^(.*?)(?:_(from)?(\d+))?$/i);
    const key = `${folder}/${name}`;
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        folder,
        title: titleCase(name),
        price: amount ? Number(amount) : null,
        from: Boolean(from),
        files: [],
      });
    }
    groups.get(key).files.push(image);
  }

  const photos = [];
  for (const g of groups.values()) {
    const images = await Promise.all(
      g.files.map(async (image) => ({
        image,
        full: (await getImage({ src: image, width: Math.min(image.width, 1600) })).src,
        thumb: (await getImage({ src: image, width: Math.min(image.width, 360) })).src,
      })),
    );
    // Sample prices only ever show in the local preview, never on the published site.
    const sample = import.meta.env.DEV && !g.price ? samplePrices[g.key] : null;
    photos.push({
      key: g.key,
      folder: g.folder,
      title: g.title,
      price: g.price ?? sample ?? null,
      from: g.from,
      images,
      image: images[0].image,
      full: images[0].full,
      thumb: images[0].thumb,
    });
  }

  // Folders listed in site.json come first, in that order; new folders are added after them.
  const extra = [...new Set(photos.map((p) => p.folder))].filter((f) => !known.includes(f)).sort();
  const categories = [
    ...site.categories,
    ...extra.map((folder) => ({ folder, title: titleCase(folder), blurb: '' })),
  ].filter((c) => photos.some((p) => p.folder === c.folder));

  const order = categories.map((c) => c.folder);
  photos.sort((a, b) => order.indexOf(a.folder) - order.indexOf(b.folder));
  photos.forEach((p, i) => {
    const cat = categories.find((c) => c.folder === p.folder);
    p.category = cat.title;
    p.blurb = cat.blurb;
    p.no = i + 1;
  });

  return { photos, categories };
}
