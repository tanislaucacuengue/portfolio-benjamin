"use strict";

const teste = require("node:test");
const afirmar = require("node:assert/strict");
const caminho = require("node:path");
const sistemaFicheiros = require("node:fs");
const sistemaTemporario = require("node:os");

const pastaTeste = sistemaFicheiros.mkdtempSync(caminho.join(sistemaTemporario.tmpdir(), "portfolio-api-"));
process.env.TURSO_DATABASE_URL = "file:" + caminho.join(pastaTeste, "teste.db");
process.env.TURSO_AUTH_TOKEN = "";
process.env.SESSION_SECRET = "chave-de-teste-nao-usar-em-producao-123456789";
process.env.ADMIN_SETUP_TOKEN = "codigo-inicial-de-teste-com-mais-de-24-caracteres";
process.env.NODE_ENV = "test";

const aplicacao = require("../api/index.js");
let servidor;
let origem;
let cookieSessao = "";
let idPublicacao = "";

async function pedidoAPI(rota, opcoes) {
  const opcoesFinais = Object.assign({ headers: { "Origin": origem, "Accept": "application/json" } }, opcoes || {});
  opcoesFinais.headers = Object.assign({}, opcoesFinais.headers || {}, { "Origin": origem, "Accept": "application/json" });
  if (cookieSessao) opcoesFinais.headers.Cookie = cookieSessao;
  return fetch(origem + rota, opcoesFinais);
}

teste("API HTTP: inicialização protegida, login, publicações, backup e sessão", async function (contexto) {
  await new Promise(function (resolver) { servidor = aplicacao.listen(0, "127.0.0.1", resolver); });
  const endereco = servidor.address();
  origem = "http://127.0.0.1:" + endereco.port;
  contexto.after(async function () {
    await new Promise(function (resolver) { servidor.close(resolver); });
    sistemaFicheiros.rmSync(pastaTeste, { recursive: true, force: true });
  });

  const estado = await pedidoAPI("/api/auth/estado");
  afirmar.equal(estado.status, 200);
  const estadoInicial = await estado.json();
  afirmar.equal(estadoInicial.configurado, false);
  afirmar.equal(estadoInicial.permitirConfiguracao, true);

  const encaminhamentoVercel = await pedidoAPI("/api/index.js?__rota=%2Fapi%2Fhealth");
  afirmar.equal(encaminhamentoVercel.status, 200);
  afirmar.equal((await encaminhamentoVercel.json()).estado, "ok");

  const origemInvalida = await fetch(origem + "/api/auth/configurar", { method: "POST", headers: { "Origin": "https://outro-dominio.example", "Content-Type": "application/json" }, body: JSON.stringify({}) });
  afirmar.equal(origemInvalida.status, 403);

  const semCodigo = await pedidoAPI("/api/auth/configurar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nome: "Benjamim", email: "benjamim@example.com", senha: "palavra-passe-com-mais-de-doze", tokenConfiguracao: "errado" }) });
  afirmar.equal(semCodigo.status, 403);

  const configuracao = await pedidoAPI("/api/auth/configurar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nome: "Benjamim Cacuengue", email: "benjamim@example.com", senha: "uma-palavra-passe-forte-123", tokenConfiguracao: process.env.ADMIN_SETUP_TOKEN }) });
  afirmar.equal(configuracao.status, 201);
  cookieSessao = configuracao.headers.get("set-cookie").split(";")[0];
  afirmar.ok(cookieSessao.startsWith("sessao_portfolio="));

  const repetirRegisto = await pedidoAPI("/api/auth/configurar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nome: "Outro", email: "outro@example.com", senha: "uma-palavra-passe-forte-123", tokenConfiguracao: process.env.ADMIN_SETUP_TOKEN }) });
  afirmar.equal(repetirRegisto.status, 409);

  const sessao = await pedidoAPI("/api/admin/eu");
  afirmar.equal(sessao.status, 200);
  afirmar.equal((await sessao.json()).administrador.email, "benjamim@example.com");

  const publico = await pedidoAPI("/api/publico");
  afirmar.equal(publico.status, 200);
  const conteudoPublico = await publico.json();
  afirmar.match(conteudoPublico.perfil.nome, /Benjamim.*Cacuengue/);
  afirmar.equal(conteudoPublico.publicacoes.length, 0);

  const criacao = await pedidoAPI("/api/admin/publicacoes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ titulo: "Primeira publicação", descricao: "Descrição de teste persistente.", imagem: "https://example.com/imagem.png", textoAlternativo: "Imagem de teste" }) });
  afirmar.equal(criacao.status, 201);
  const criada = await criacao.json();
  idPublicacao = criada.publicacao.id;
  afirmar.ok(idPublicacao);

  const reler = await pedidoAPI("/api/publico");
  const conteudoRelido = await reler.json();
  afirmar.equal(conteudoRelido.publicacoes.length, 1);
  afirmar.equal(conteudoRelido.publicacoes[0].titulo, "Primeira publicação");

  const backup = await pedidoAPI("/api/admin/backup");
  afirmar.equal(backup.status, 200);
  const dadosBackup = await backup.json();
  afirmar.equal(dadosBackup.publicacoes.length, 1);
  afirmar.equal(dadosBackup.publicacoes[0].imagem, "https://example.com/imagem.png");
  afirmar.equal(JSON.stringify(dadosBackup).includes("hash_senha"), false);
  afirmar.equal(JSON.stringify(dadosBackup).includes(process.env.ADMIN_SETUP_TOKEN), false);

  const semSessao = await fetch(origem + "/api/admin/backup", { headers: { "Accept": "application/json" } });
  afirmar.equal(semSessao.status, 401);

  const remocao = await pedidoAPI("/api/admin/publicacoes/" + encodeURIComponent(idPublicacao), { method: "DELETE" });
  afirmar.equal(remocao.status, 204);
  const depoisDeRemover = await (await pedidoAPI("/api/publico")).json();
  afirmar.equal(depoisDeRemover.publicacoes.length, 0);

  const logout = await pedidoAPI("/api/auth/sair", { method: "POST" });
  afirmar.equal(logout.status, 200);
  cookieSessao = "";
  afirmar.equal((await pedidoAPI("/api/admin/eu")).status, 401);

  const loginInvalido = await pedidoAPI("/api/auth/entrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "benjamim@example.com", senha: "errada" }) });
  afirmar.equal(loginInvalido.status, 401);
  const login = await pedidoAPI("/api/auth/entrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "benjamim@example.com", senha: "uma-palavra-passe-forte-123" }) });
  afirmar.equal(login.status, 200);
  cookieSessao = login.headers.get("set-cookie").split(";")[0];
  afirmar.equal((await pedidoAPI("/api/admin/eu")).status, 200);
});
