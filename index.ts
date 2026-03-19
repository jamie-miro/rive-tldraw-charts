const MIME_TYPES: Record<string, string> = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".riv": "application/octet-stream",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

function getMimeType(path: string): string {
  const ext = path.slice(path.lastIndexOf("."));
  return MIME_TYPES[ext] ?? "application/octet-stream";
}

const server = Bun.serve({
  port: 4001,
  async fetch(req) {
    const url = new URL(req.url);
    let pathname = url.pathname === "/" ? "/chart.html" : url.pathname;

    const filePath = `./public${pathname}`;
    const file = Bun.file(filePath);

    if (await file.exists()) {
      return new Response(file, {
        headers: {
          "Content-Type": getMimeType(pathname),
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    return new Response("Not Found", { status: 404 });
  },
});

console.log(`Water Bar Chart server running at http://localhost:${server.port}`);
