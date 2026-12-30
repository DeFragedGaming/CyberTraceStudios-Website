import { BlogError } from "./blog-store.js";

const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });
export async function csrfFor(request) {
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token) throw new BlogError("Authentication required.", 403);
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode("cybertrace-blog-csrf-v1:" + token));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2,"0")).join("");
}
function equal(a,b) {
  if (typeof a !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < b.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
const blogFields = ["csrf","id","revision","intent","title","slug","excerpt","body","category","tags"];
export async function readBlogForm(request, allowed = blogFields, maxBytes = 512 * 1024) {
  if (request.headers.get("Origin") !== "https://cybertracestudios.com") throw new BlogError("Cross-origin form submission rejected.", 403);
  const fetchSite = request.headers.get("Sec-Fetch-Site");
  if (fetchSite && fetchSite !== "same-origin") throw new BlogError("Cross-origin form submission rejected.", 403);
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/x-www-form-urlencoded") throw new BlogError("Unsupported form encoding.", 415);
  if (Number(request.headers.get("Content-Length") || 0) > maxBytes) throw new BlogError("Article form is too large.", 413);
  const reader = request.body?.getReader();
  if (!reader) throw new BlogError("Missing form.");
  const buffers = [];
  let bytes = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maxBytes) { await reader.cancel(); throw new BlogError("Article form is too large.", 413); }
    buffers.push(value);
  }
  const joined = new Uint8Array(bytes);
  let offset = 0;
  for (const buffer of buffers) { joined.set(buffer, offset); offset += buffer.byteLength; }
  let text;
  try { text = decoder.decode(joined); } catch { throw new BlogError("Invalid form encoding."); }
  const params = new URLSearchParams(text);
  const fields = Object.create(null);
  for (const [key, value] of params) {
    if (!allowed.includes(key) || Object.hasOwn(fields,key)) throw new BlogError("Invalid form fields.");
    fields[key] = value;
  }
  if (!equal(fields.csrf, await csrfFor(request))) throw new BlogError("Your session changed or the form expired. Reload the editor and try again.", 403);
  return fields;
}
