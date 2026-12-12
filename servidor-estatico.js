"use strict";

const moduloHttp = require("node:http");
const moduloFs = require("node:fs");
const moduloPath = require("node:path");

const pastaPublica = __dirname;
const porta = Number(process.env.PORT || 3000);
const tiposConteudo = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon"
};

function responder(servidorResposta, codigo, cabecalhos, conteudo) {
  servidorResposta.writeHead(codigo, cabecalhos);
  servidorResposta.end(conteudo);
}

const servidor = moduloHttp.createServer(function (pedido, resposta) {
  if (pedido.method !== "GET" && pedido.method !== "HEAD") {
    responder(resposta, 405, { "Content-Type": "text/plain; charset=utf-8", "Allow": "GET, HEAD" }, "Método não suportado");
    return;
  }

  let caminhoPedido;
  try {
    caminhoPedido = decodeURIComponent(new URL(pedido.url, "http://localhost").pathname);
  } catch (erro) {
    responder(resposta, 400, { "Content-Type": "text/plain; charset=utf-8" }, "Pedido inválido");
    return;
  }

  if (caminhoPedido === "/gestao" || caminhoPedido === "/gestao/") caminhoPedido = "/gestao.html";
  if (caminhoPedido === "/") caminhoPedido = "/index.html";
  const caminhoFicheiro = moduloPath.resolve(pastaPublica, "." + caminhoPedido);
  if (caminhoFicheiro !== pastaPublica && !caminhoFicheiro.startsWith(pastaPublica + moduloPath.sep)) {
    responder(resposta, 403, { "Content-Type": "text/plain; charset=utf-8" }, "Acesso recusado");
    return;
  }

  moduloFs.stat(caminhoFicheiro, function (erroEstado, estado) {
    if (erroEstado || !estado.isFile()) {
      responder(resposta, 404, { "Content-Type": "text/plain; charset=utf-8" }, "Página não encontrada");
      return;
    }
    const tipo = tiposConteudo[moduloPath.extname(caminhoFicheiro).toLowerCase()] || "application/octet-stream";
    const cabecalhos = {
      "Content-Type": tipo,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
      "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; frame-src https:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"
    };
    resposta.writeHead(200, cabecalhos);
    if (pedido.method === "HEAD") {
      resposta.end();
      return;
    }
    const fluxo = moduloFs.createReadStream(caminhoFicheiro);
    fluxo.on("error", function () {
      if (!resposta.headersSent) resposta.writeHead(500);
      resposta.end("Erro ao ler o ficheiro");
    });
    fluxo.pipe(resposta);
  });
});

servidor.listen(porta, "0.0.0.0", function () {
  console.log("Pré-visualização estática disponível na porta " + porta + ".");
});

process.on("SIGTERM", function () { servidor.close(function () { process.exit(0); }); });
process.on("SIGINT", function () { servidor.close(function () { process.exit(0); }); });
