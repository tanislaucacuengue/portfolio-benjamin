"use strict";

const fs = require("node:fs");
const caminho = require("node:path");
const raiz = __dirname;
const destino = caminho.join(raiz, "public");

fs.mkdirSync(destino, { recursive: true });
for (const ficheiro of ["index.html", "gestao.html"]) {
  fs.copyFileSync(caminho.join(raiz, ficheiro), caminho.join(destino, ficheiro));
}
const origemRecursos = caminho.join(raiz, "assets");
const destinoRecursos = caminho.join(destino, "assets");
fs.rmSync(destinoRecursos, { recursive: true, force: true });
fs.cpSync(origemRecursos, destinoRecursos, { recursive: true });
console.log("Ficheiros públicos preparados em public/.");
