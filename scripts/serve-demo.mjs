import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";

const root = new URL("../", import.meta.url);
const types = new Map([
  [".html", "text/html; charset=utf-8"], [".css", "text/css; charset=utf-8"],
  [".mjs", "text/javascript; charset=utf-8"], [".png", "image/png"],
]);
const port = Number(process.env.PORT || 4173);

createServer(async (request, response) => {
  const path = new URL(request.url, "http://localhost").pathname;
  const file = path === "/" ? "web/index.html" : path.slice(1);
  const type = types.get(extname(file));
  if (!type || !/^(?:web|src)\/(?:[\w-]+\/)*[\w-]+\.(?:html|css|mjs|png)$/.test(file)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(new URL(file, root));
    response.writeHead(200, { "Content-Type": type, "X-Content-Type-Options": "nosniff" });
    response.end(data);
  } catch {
    response.writeHead(404).end();
  }
}).listen(port, process.env.DEMO_HOST || "127.0.0.1", function () {
  console.log(`拾卷 Demo http://${this.address().address}:${port}/`);
});
