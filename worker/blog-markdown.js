import MarkdownIt from "markdown-it";

const md = new MarkdownIt({ html: false, linkify: false, typographer: false, breaks: true });
const standardValidate = md.validateLink.bind(md);
md.validateLink = value => {
  if (!standardValidate(value) || /[\u0000-\u0020\u007f]/.test(value)) return false;
  try {
    const url = new URL(value, "https://cybertracestudios.com");
    return url.protocol === "https:" || url.protocol === "http:";
  } catch { return false; }
};
const linkOpen = md.renderer.rules.link_open;
md.renderer.rules.link_open = (tokens, index, options, env, self) => {
  tokens[index].attrSet("rel", "noopener noreferrer");
  return linkOpen ? linkOpen(tokens, index, options, env, self) : self.renderToken(tokens, index, options);
};
const imageRule = md.renderer.rules.image;
md.renderer.rules.image = (tokens, index, options, env, self) => {
  const token = tokens[index];
  if (!/^\/media\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(token.attrGet("src") || "")) return md.utils.escapeHtml(token.content || "Image unavailable");
  token.attrSet("loading","lazy");
  return imageRule(tokens,index,options,env,self);
};
export function renderMarkdown(body) { return md.render(String(body || "")); }
