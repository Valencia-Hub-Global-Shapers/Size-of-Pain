// json.js - loads the JSON files of the site. A copy is kept for the visit,
// so that the next page can be drawn at once; the file is then downloaded
// again in the background, for the page after that.

const PREFIX = 'size-of-pain:file:';
const requests = new Map();

function readCopy(url) {
  try {
    return JSON.parse(sessionStorage.getItem(PREFIX + url));
  } catch {
    return null;
  }
}

async function download(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
  const text = await res.text();
  const data = JSON.parse(text);
  try {
    sessionStorage.setItem(PREFIX + url, text);
  } catch {
    // Storage is full or turned off: the next page downloads it again.
  }
  return data;
}

/** The contents of a JSON file, by its path from the root of the site. */
export function loadJson(path) {
  const url = new URL(`../${path}`, import.meta.url).href;
  if (!requests.has(url)) {
    const copy = readCopy(url);
    const fresh = download(url);
    fresh.catch(() => {
      if (!copy) requests.delete(url);
    });
    requests.set(url, copy ? Promise.resolve(copy) : fresh);
  }
  return requests.get(url);
}
