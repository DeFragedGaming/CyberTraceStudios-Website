import MarkdownIt from "markdown-it";

const md = new MarkdownIt({ html: false, linkify: false, typographer: false, breaks: true }).disable(["image"]);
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
export function renderMarkdown(body) { return md.render(String(body || "")); }
