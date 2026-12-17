import { pathToFileURL } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";
import { Script } from "node:vm";
const read = (name) => readFileSync("src/" + name, "utf8");
const modules = ["math", "examples", "physics", "levels", "ratings", "audio", "game"];
// Each module has its own scope. Bundle named imports for offline file:// play.
function bundle(name) {
  const exports = [];
  const body = read(name + ".mjs")
    .replace(/^import\s*\{([^}]+)\}\s*from\s*["']\.\/(\w+)\.mjs["'];?/gm, "const {$1}=modules.$2;")
    .replace(/^export (function|const) (\w+)/gm, (_, kind, id) => {
      exports.push(id);
      return kind + " " + id;
    });
  return "modules." + name + "=(()=>{\n" + body + "\nreturn {" + exports.join(",") + "};})();";
}
const js = '"use strict";{const modules={};\n' + modules.map(bundle).join("\n") + "\n}";
new Script(js);
export const html = read("page.html")
  .replace(/\/\*STYLE\*\//, () => read("style.css"))
  .replace(/\/\*GAME\*\//, () => js);
if (!html.includes(js) || !html.includes(read("style.css"))) throw Error("Missing template slot");
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  writeFileSync("index.html", html);
