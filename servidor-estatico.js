"use strict";

const express = require("express");
const caminho = require("node:path");
const aplicacao = require("./api/index.js");

const pastaPublica = caminho.join(__dirname, "public");
const porta = Number(process.env.PORT || 3000);

aplicacao.use(express.static(pastaPublica, {
  dotfiles: "deny",
  etag: true,
  index: "index.html",
  maxAge: process.env.NODE_ENV === "production" ? "1h" : 0,
  setHeaders: function (resposta, ficheiro) {
    resposta.setHeader("X-Content-Type-Options", "nosniff");
    resposta.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    if (caminho.basename(ficheiro).endsWith(".html")) resposta.setHeader("Cache-Control", "no-cache");
  }
}));

aplicacao.get("/gestao", function (pedido, resposta) {
  resposta.sendFile(caminho.join(pastaPublica, "gestao.html"));
});

aplicacao.get("/", function (pedido, resposta) {
  resposta.sendFile(caminho.join(pastaPublica, "index.html"));
});

aplicacao.use(function (pedido, resposta) {
  resposta.status(404).send("Página não encontrada");
});

const servidor = aplicacao.listen(porta, "0.0.0.0", function () {
  console.log("Portfólio Express disponível na porta " + porta + ".");
});

function terminar() {
  servidor.close(function () { process.exit(0); });
}
process.on("SIGTERM", terminar);
process.on("SIGINT", terminar);
