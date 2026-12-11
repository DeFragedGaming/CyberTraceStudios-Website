import { readFile, writeFile, mkdir } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const page = 'https://cybertrace.itch.io/precision-boundaries';
const fetchOptions = { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' }, signal: AbortSignal.timeout(20000) };
function detect(bytes) {
  if (bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'png';
  if (bytes[0]===255 && bytes[1]===216 && bytes[2]===255) return 'jpg';
  if (bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP') return 'webp';
  throw new Error('The selected file is not a PNG, JPEG or WebP image.');
}
try {
  let bytes;
  if (process.argv[2]) bytes = await readFile(process.argv[2]);
  else {
    const res = await fetch(page,fetchOptions);
    if (!res.ok) throw new Error(`Itch returned HTTP ${res.status}`);
    const html = await res.text();
    const tags = html.match(/<meta\b[^>]*>/gi) || [];
    const attrs = tag => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gsi)].map(m=>[m[1].toLowerCase(),m[3]]));
    const meta = tags.map(attrs).find(a=>(a.property||a.name)==='og:image' && a.content);
    if (!meta) throw new Error('No Open Graph cover image found on the Itch page.');
    const url = new URL(meta.content.replace(/&amp;/g,'&'),page);
    if (url.protocol!=='https:' || !(url.hostname==='itch.io'||url.hostname.endsWith('.itch.io')||url.hostname==='itch.zone'||url.hostname.endsWith('.itch.zone')||url.hostname==='itchcdn.com'||url.hostname.endsWith('.itchcdn.com'))) throw new Error(`Unexpected artwork host: ${url.hostname}`);
    const cover = await fetch(url,{...fetchOptions,signal:AbortSignal.timeout(20000)});
    if(!cover.ok) throw new Error(`Image request returned HTTP ${cover.status}`);
    bytes = Buffer.from(await cover.arrayBuffer());
  }
  if(bytes.length>20*1024*1024 || bytes.length<100) throw new Error('Image size is outside the allowed range.');
  const ext=detect(bytes);
  const asset=`/assets/artwork/precision-boundaries.${ext}`;
  await mkdir(new URL('public/assets/artwork/',root),{recursive:true});
  await writeFile(new URL(`public${asset}`,root),bytes);
  const manifest=new URL('src/artwork.json',root);
  const data=JSON.parse(await readFile(manifest,'utf8'));
  data['precision-boundaries']=asset;
  await writeFile(manifest,JSON.stringify(data,null,2)+'\n');
  console.log(`Precision Boundaries artwork saved to ${asset}`);
} catch(error) {
  console.error(`Artwork import failed: ${error.message}\nSave the actual cover from your Itch project to your computer, then run npm run import:itch-art -- "C:\\path\\to\\cover.png"`);
  process.exitCode=1;
}
