// Shopify's image server resizes and picks WebP/AVIF itself when asked for a width.
// Other addresses (local seed photos, later Cloudinary) are used as they are.
const resizable = (url) => url.startsWith('https://cdn.shopify.com/');

const sized = (url, width) => {
  const resized = new URL(url);
  resized.searchParams.set('width', width);
  return resized.href;
};

export function imageProps(url, widths = [320, 640, 960]) {
  if (!resizable(url)) return { src: url };
  return {
    src: sized(url, widths.at(-1)),
    srcSet: widths.map((w) => `${sized(url, w)} ${w}w`).join(', '),
  };
}
