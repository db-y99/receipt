const DEFAULT_CMS_API_ORIGIN = "https://y99.vn";

export function getCmsApiOrigin() {
  return process.env.CMS_API_ORIGIN?.trim() || DEFAULT_CMS_API_ORIGIN;
}

export function cmsApiHeaders(init) {
  const headers = new Headers(init);
  const origin = getCmsApiOrigin();
  headers.set("Origin", origin);
  if (!headers.has("Referer")) {
    headers.set("Referer", `${origin}/`);
  }
  return headers;
}

export function cmsFetch(input, init) {
  return fetch(input, {
    ...init,
    headers: cmsApiHeaders(init?.headers),
  });
}
