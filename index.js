"use strict";

// Entrada raíz reconhecida pelo runtime Express do Vercel.
// A API define as rotas /api/*; os ficheiros estáticos são servidos pelo CDN
// a partir de public/, conforme a documentação da plataforma.
module.exports = require("./api/index.js");
