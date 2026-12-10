import audioSizes from "./.open-next/audio-sizes.json";
import openNext from "./.open-next/worker.js";
export * from "./.open-next/worker.js";

// Workers Static Assets pode devolver 200 para um Range. O player precisa
// de um trecho 206 para avançar sem baixar a faixa inteira.
function audioResponse(request, response, pathname) {
  const headers = new Headers(response.headers);
  headers.set("Accept-Ranges", "bytes");
  const range = request.headers.get("Range");
  const ifRange = request.headers.get("If-Range");
  // A resposta de ASSETS pode chegar por streaming sem Content-Length.
  const size = Number(headers.get("Content-Length")) || audioSizes[pathname];
  const match = range?.match(/^bytes=(\d*)-(\d*)$/i);

  if (request.method !== "GET" || response.status !== 200 || !response.body ||
      !size || !match || (!match[1] && !match[2]) ||
      (ifRange && ifRange !== headers.get("ETag") && ifRange !== headers.get("Last-Modified"))) {
    return new Response(response.body, { status: response.status, headers });
  }

  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start > end || start >= size) {
    void response.body.cancel();
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }

  let offset = 0;
  const part = response.body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      const from = Math.max(0, start - offset);
      const to = Math.min(chunk.length, end + 1 - offset);
      if (from < to) controller.enqueue(chunk.subarray(from, to));
      offset += chunk.length;
      if (offset > end) controller.terminate();
    },
  }));
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(part, { status: 206, headers });
}

const worker = {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    // O adaptador atende os endpoints de otimização antes do proxy de sessão.
    // O site usa imagens diretas e mantém as capas sob o login da biblioteca.
    if (/^\/(?:_next\/image\/?$|cdn-cgi\/image\/)/.test(pathname)) {
      return new Response(null, { status: 404 });
    }

    const response = await openNext.fetch(request, env, ctx);
    if (pathname.startsWith("/content/") || pathname.startsWith("/fr/")) {
      const asset = new Response(response.body, response);
      asset.headers.set("Cache-Control", "private, no-cache");
      if (asset.headers.get("Content-Type")?.startsWith("audio/")) {
        return audioResponse(request, asset, pathname);
      }
      return asset;
    }
    return response;
  },
};

export default worker;
