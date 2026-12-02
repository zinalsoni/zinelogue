import { getImage } from 'astro:assets';
import site from '../../content/site.json';

// Every image inside /photos/<folder>/ is picked up automatically.
const files = import.meta.glob('/photos/*/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  import: 'default',
});

const titleCase = (s) =>
  s
    .replace(/^\d+[-_ ]*/, '')
    .replace(/[-_]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());

export async function loadPhotos() {
  const known = site.categories.map((c) => c.folder);
  const photos = [];

  for (const [path, image] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))) {
    const [, , folder, file] = path.split('/');
    const name = file.replace(/\.[^.]+$/, '');
    const full = await getImage({ src: image, width: Math.min(image.width, 1600) });
    photos.push({ key: `${folder}/${name}`, folder, title: titleCase(name), image, full: full.src });
  }

  // Folders listed in site.json come first, in that order; new folders are added after them.
  const extra = [...new Set(photos.map((p) => p.folder))].filter((f) => !known.includes(f)).sort();
  const categories = [
    ...site.categories,
    ...extra.map((folder) => ({ folder, title: titleCase(folder), blurb: '' })),
  ].filter((c) => photos.some((p) => p.folder === c.folder));

  const order = categories.map((c) => c.folder);
  photos.sort((a, b) => order.indexOf(a.folder) - order.indexOf(b.folder));
  for (const p of photos) p.category = categories.find((c) => c.folder === p.folder).title;

  return { photos, categories };
}
