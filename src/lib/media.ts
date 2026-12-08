// Tina's media fields hold "/assets/images/<file>" (relative to src/). Built
// against Tina Cloud, the same field comes back as a URL on Tina's media
// server, "https://assets.tina.io/<client id>/<file>", with the media root
// left off; this turns it back into the local path.
const TINA_CLOUD = /^https:\/\/assets\.tina\.io\/[^/]+\//;

/** The local content path for an image field's value, from either form. */
export function mediaPath(src: string): string {
  return TINA_CLOUD.test(src) ? src.replace(TINA_CLOUD, '/assets/images/') : src;
}
