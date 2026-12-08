import MarkdownIt from "markdown-it";
import anchor from "markdown-it-anchor";
import { slug } from "github-slugger";
import Prism from "prismjs";
import loadLanguages from "prismjs/components/index.js";

loadLanguages(["jsx", "tsx", "css", "markup", "bash", "json", "diff"]);

const grammars = {
  js: "jsx",
  javascript: "jsx",
  jsx: "jsx",
  ts: "tsx",
  typescript: "tsx",
  tsx: "tsx",
  css: "css",
  html: "markup",
  sh: "bash",
  bash: "bash",
  json: "json",
  diff: "diff",
};

function highlight(code, lang) {
  let name = grammars[lang];
  return name == null ? "" : Prism.highlight(code, Prism.languages[name], name);
}

const textOf = (inline) =>
  inline.children
    .filter((t) => t.type === "text" || t.type === "code_inline")
    .map((t) => t.content)
    .join("");

// `<!-- board: name -->` in the docs becomes a live board on the site. On
// GitHub and npm the comment renders as nothing.
function boards(md) {
  md.core.ruler.push("shudan_boards", (state) => {
    for (let token of state.tokens) {
      if (token.type !== "html_block") continue;

      let match = /^<!--\s*board:\s*([\w-]+)\s*-->\s*$/.exec(token.content);
      if (match == null) continue;

      token.content = `<figure class="board" data-board="${match[1]}"></figure>\n`;
    }
  });
}

// Props are documented as top-level list items that start with the prop name
// in backticks. Give each one an id so it can be linked to.
function propAnchors(md) {
  md.core.ruler.push("shudan_prop_anchors", (state) => {
    let { tokens } = state;
    let used = new Set(
      tokens
        .filter((t) => t.type === "heading_open")
        .map((t) => t.attrGet("id")),
    );
    let lists = [];

    for (let i = 0; i < tokens.length; i++) {
      let token = tokens[i];

      if (/_list_open$/.test(token.type)) lists.push(token.type);
      else if (/_list_close$/.test(token.type)) lists.pop();

      if (
        token.type !== "list_item_open" ||
        lists.length !== 1 ||
        lists[0] !== "bullet_list_open"
      )
        continue;

      let inline = tokens[i + 2];
      let [first] = inline?.children ?? [];
      if (inline?.type !== "inline" || first?.type !== "code_inline") continue;

      let base = slug(first.content);
      let id = base;
      for (let n = 1; used.has(id); n++) id = `${base}-${n}`;
      used.add(id);

      token.attrSet("id", id);
      token.attrSet("class", "prop");

      let open = new state.Token("link_open", "a", 1);
      open.attrSet("href", `#${id}`);
      open.attrSet("class", "prop-link");
      let close = new state.Token("link_close", "a", -1);

      inline.children = [open, first, close, ...inline.children.slice(1)];
    }
  });
}

const anchors = {
  slugify: slug,
  level: [2, 3, 4],
  tabIndex: false,
  permalink: anchor.permalink.linkInsideHeader({
    symbol: "#",
    placement: "after",
    class: "anchor",
    ariaHidden: true,
  }),
};

const docs = new MarkdownIt({ html: true, linkify: true, highlight })
  .use(anchor, anchors)
  .use(boards)
  .use(propAnchors);

// Changelog posts are Markdown files rendered by Eleventy with this.
export const posts = new MarkdownIt({ html: true, linkify: true, highlight })
  .use(anchor, anchors)
  .use(boards);

// Release notes include pull request titles written by contributors, so raw
// HTML stays off.
const notes = new MarkdownIt({ html: false, linkify: true, highlight }).use(
  (md) =>
    // Notes sit under the release's own heading.
    md.core.ruler.push("shudan_demote_headings", (state) => {
      for (let token of state.tokens) {
        if (!/^heading_/.test(token.type)) continue;
        token.tag = `h${Math.min(+token.tag[1] + 1, 6)}`;
      }
    }),
);

// Renders a docs file. Returns the HTML without its top-level title, and the
// headings for the sidebar as [{id, text, children: [{id, text}]}].
export function renderDocs(source) {
  let env = {};
  let tokens = docs.parse(source, env);

  if (tokens[0]?.type === "heading_open" && tokens[0].tag === "h1") {
    tokens = tokens.slice(3);
  }

  let toc = [];

  tokens.forEach((token, i) => {
    if (token.type !== "heading_open" || token.level !== 0) return;

    let entry = { id: token.attrGet("id"), text: textOf(tokens[i + 1]) };

    if (token.tag === "h2") toc.push({ ...entry, children: [] });
    else if (token.tag === "h3") toc.at(-1)?.children.push(entry);
  });

  return { html: docs.renderer.render(tokens, docs.options, env), toc };
}

// GitHub shows these as short links in its own UI; do the same here.
export function renderNotes(source, repo) {
  let text = (source ?? "")
    .replace(
      /(^|[\s(])https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/(?:pull|issues)\/(\d+)\b/gm,
      (url, pre, name, number) =>
        `${pre}[${name === repo ? "" : name}#${number}](${url.trim().replace(/^\(/, "")})`,
    )
    .replace(
      /(^|[\s(])https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/compare\/(\S+)/gm,
      (url, pre, range) => `${pre}[${range}](${url.trim().replace(/^\(/, "")})`,
    )
    .replace(
      /(^|[\s(])@([a-z\d](?:[a-z\d-]*[a-z\d])?)(\[bot\])?/gim,
      (_, pre, name, bot) =>
        bot
          ? `${pre}[${name}](https://github.com/apps/${name})`
          : `${pre}[@${name}](https://github.com/${name})`,
    );

  return notes.render(text);
}
