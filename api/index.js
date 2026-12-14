"use strict";

const express = require("express");
const crypto = require("node:crypto");
const { promisify } = require("node:util");
const { createClient } = require("@libsql/client");
const { put } = require("@vercel/blob");
const multer = require("multer");

const servidor = express();
const derivarChave = promisify(crypto.scrypt);
const tamanhoMaximoImagem = 8 * 1024 * 1024;
const duracaoSessao = 7 * 24 * 60 * 60;
const perfilInicial = {
  nome: "Benjamim Tanislau José Cacuengue",
  titulo: "Estudante de Informática · Programador em formação",
  descricao: "Tenho 18 anos e frequento a 13.ª classe de Informática no Instituto Politécnico Privado Smart Bits (IPPS). Sou jovem criativo, procuro crescer e gosto de participar em actividades. Estou a aprofundar programação e desenvolvimento web.",
  idade: 18,
  classe: "13.ª classe",
  escola: "Instituto Politécnico Privado Smart Bits (IPPS)",
  imagem: ""
};

servidor.disable("x-powered-by");
servidor.use(express.json({ limit: "32kb" }));
servidor.use(function (pedido, resposta, seguinte) {
  resposta.setHeader("X-Content-Type-Options", "nosniff");
  resposta.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  resposta.setHeader("Cache-Control", "no-store");
  seguinte();
});
servidor.use(function (pedido, resposta, seguinte) {
  const caminhoOriginal = pedido.query && pedido.query.__rota;
  if (typeof caminhoOriginal === "string" && /^\/api\/[a-z0-9/_-]+$/i.test(caminhoOriginal)) pedido.url = caminhoOriginal;
  seguinte();
});

let clienteBase;
let preparacaoBase;
function obterBase() {
  if (!clienteBase) {
    const endereco = process.env.TURSO_DATABASE_URL || process.env.LIBSQL_DATABASE_URL || (process.env.NODE_ENV === "production" ? "" : "file:./portfolio.local.db");
    if (!endereco) throw new Error("TURSO_DATABASE_URL não está configurado.");
    const opcoes = { url: endereco };
    const chave = process.env.TURSO_AUTH_TOKEN || process.env.LIBSQL_AUTH_TOKEN;
    if (chave) opcoes.authToken = chave;
    clienteBase = createClient(opcoes);
  }
  if (!preparacaoBase) {
    preparacaoBase = (async function () {
      const base = clienteBase;
      await base.batch([
        "CREATE TABLE IF NOT EXISTS administradores (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, nome TEXT NOT NULL, hash_senha TEXT NOT NULL, sal_senha TEXT NOT NULL, criado_em TEXT NOT NULL)",
        "CREATE TABLE IF NOT EXISTS publicacoes (id TEXT PRIMARY KEY, titulo TEXT NOT NULL, descricao TEXT NOT NULL, imagem_url TEXT NOT NULL, texto_alternativo TEXT NOT NULL DEFAULT '', criado_em TEXT NOT NULL)",
        "CREATE TABLE IF NOT EXISTS configuracoes (chave TEXT PRIMARY KEY, valor TEXT NOT NULL, actualizado_em TEXT NOT NULL)",
        "CREATE TABLE IF NOT EXISTS tentativas_login (id INTEGER PRIMARY KEY AUTOINCREMENT, ip_hash TEXT NOT NULL, criado_em INTEGER NOT NULL)"
      ], "write");
      return base;
    })().catch(function (erro) {
      preparacaoBase = null;
      clienteBase = null;
      throw erro;
    });
  }
  return preparacaoBase;
}

function responderErro(resposta, codigo, mensagem) {
  return resposta.status(codigo).json({ erro: mensagem });
}

function mesmoSegredo(valor, esperado) {
  if (typeof valor !== "string" || typeof esperado !== "string") return false;
  const recebido = Buffer.from(valor);
  const correcto = Buffer.from(esperado);
  return recebido.length === correcto.length && crypto.timingSafeEqual(recebido, correcto);
}

function origemValida(pedido) {
  const origem = pedido.get("origin");
  if (!origem) return false;
  try {
    const endereco = new URL(origem);
    const anfitriao = pedido.get("x-forwarded-host") || pedido.get("host");
    return endereco.host === anfitriao && (endereco.protocol === "https:" || process.env.NODE_ENV !== "production");
  } catch (erro) {
    return false;
  }
}

function lerCookie(pedido, nome) {
  const cabecalho = pedido.headers.cookie || "";
  const item = cabecalho.split(";").map(function (parte) { return parte.trim(); }).find(function (parte) { return parte.startsWith(nome + "="); });
  return item ? decodeURIComponent(item.slice(nome.length + 1)) : "";
}

function segredoSessao() {
  const segredo = process.env.SESSION_SECRET;
  if (segredo && segredo.length >= 32) return segredo;
  if (process.env.NODE_ENV === "production") return "";
  return "desenvolvimento-local-nao-usar-em-producao-2026";
}

function assinarSessao(conteudo) {
  return crypto.createHmac("sha256", segredoSessao()).update(conteudo).digest("base64url");
}

function criarSessao(id) {
  const conteudo = Buffer.from(JSON.stringify({ id: id, expira: Math.floor(Date.now() / 1000) + duracaoSessao })).toString("base64url");
  return conteudo + "." + assinarSessao(conteudo);
}

function lerSessao(pedido) {
  const segredo = segredoSessao();
  if (!segredo) return null;
  const token = lerCookie(pedido, "sessao_portfolio");
  const partes = token.split(".");
  if (partes.length !== 2) return null;
  const assinaturaEsperada = Buffer.from(assinarSessao(partes[0]));
  const assinaturaRecebida = Buffer.from(partes[1]);
  if (assinaturaEsperada.length !== assinaturaRecebida.length || !crypto.timingSafeEqual(assinaturaEsperada, assinaturaRecebida)) return null;
  try {
    const dados = JSON.parse(Buffer.from(partes[0], "base64url").toString("utf8"));
    if (!dados.id || dados.expira < Math.floor(Date.now() / 1000)) return null;
    return dados.id;
  } catch (erro) {
    return null;
  }
}

function definirCookie(resposta, token) {
  const seguro = process.env.NODE_ENV === "production" ? "; Secure" : "";
  resposta.setHeader("Set-Cookie", "sessao_portfolio=" + encodeURIComponent(token) + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" + duracaoSessao + seguro);
}

async function exigirAdministrador(pedido, resposta, seguinte) {
  try {
    const id = lerSessao(pedido);
    if (!id) return responderErro(resposta, 401, "Inicia sessão para continuares.");
    const base = await obterBase();
    const registo = await base.execute({ sql: "SELECT id, email, nome FROM administradores WHERE id = ?", args: [id] });
    if (!registo.rows.length) return responderErro(resposta, 401, "A sessão já não é válida.");
    pedido.administrador = registo.rows[0];
    seguinte();
  } catch (erro) {
    console.error("Falha ao validar sessão:", erro.message);
    responderErro(resposta, 503, "A base de dados não está disponível neste momento.");
  }
}

function exigirOrigem(pedido, resposta, seguinte) {
  if (!origemValida(pedido)) return responderErro(resposta, 403, "Pedido bloqueado por validação de origem.");
  seguinte();
}

function validarEnderecoImagem(valor) {
  if (typeof valor !== "string" || valor.length > 2048) return "";
  try {
    const endereco = new URL(valor);
    if (endereco.protocol !== "https:" || endereco.username || endereco.password) return "";
    return endereco.href;
  } catch (erro) {
    return "";
  }
}

async function obterPerfil(base) {
  const resultado = await base.execute({ sql: "SELECT valor FROM configuracoes WHERE chave = ?", args: ["perfil"] });
  if (!resultado.rows.length) return Object.assign({}, perfilInicial);
  try {
    return Object.assign({}, perfilInicial, JSON.parse(resultado.rows[0].valor));
  } catch (erro) {
    return Object.assign({}, perfilInicial);
  }
}

servidor.get("/api/health", async function (pedido, resposta) {
  try {
    await obterBase();
    return resposta.json({ estado: "ok", base: "ligada", armazenamento: Boolean(process.env.BLOB_READ_WRITE_TOKEN) });
  } catch (erro) {
    console.error("Health check sem base:", erro.message);
    return responderErro(resposta, 503, "A base de dados ainda não está configurada.");
  }
});

servidor.get("/api/auth/estado", async function (pedido, resposta) {
  try {
    const base = await obterBase();
    const resultado = await base.execute("SELECT COUNT(*) AS total FROM administradores");
    const total = Number(resultado.rows[0].total || 0);
    return resposta.json({ configurado: total > 0, permitirConfiguracao: total === 0 && Boolean(process.env.ADMIN_SETUP_TOKEN), sessao: Boolean(lerSessao(pedido)) });
  } catch (erro) {
    console.error("Não foi possível obter o estado de autenticação:", erro.message);
    return responderErro(resposta, 503, "A gestão está temporariamente indisponível. Confirma a ligação à base de dados.");
  }
});

servidor.post("/api/auth/configurar", exigirOrigem, async function (pedido, resposta) {
  const nome = String(pedido.body.nome || "").trim().slice(0, 80);
  const email = String(pedido.body.email || "").trim().toLowerCase().slice(0, 254);
  const senha = String(pedido.body.senha || "");
  const tokenConfiguracao = String(pedido.body.tokenConfiguracao || "");
  const tokenEsperado = process.env.ADMIN_SETUP_TOKEN || "";
  if (!tokenEsperado || tokenEsperado.length < 24 || !mesmoSegredo(tokenConfiguracao, tokenEsperado)) return responderErro(resposta, 403, "Código de configuração inválido ou não definido.");
  if (!nome || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || senha.length < 12 || senha.length > 200) return responderErro(resposta, 400, "Preenche o nome, um e-mail válido e uma palavra-passe com pelo menos 12 caracteres.");
  if (process.env.NODE_ENV === "production" && !segredoSessao()) return responderErro(resposta, 503, "A chave segura de sessão ainda não está configurada.");
  try {
    const base = await obterBase();
    const existentes = await base.execute("SELECT COUNT(*) AS total FROM administradores");
    if (Number(existentes.rows[0].total) > 0) return responderErro(resposta, 409, "A conta de administrador já foi criada.");
    const sal = crypto.randomBytes(16).toString("hex");
    const resumo = await derivarChave(senha, sal, 64);
    const id = crypto.randomUUID();
    await base.execute({ sql: "INSERT INTO administradores (id, email, nome, hash_senha, sal_senha, criado_em) VALUES (?, ?, ?, ?, ?, ?)", args: [id, email, nome, Buffer.from(resumo).toString("hex"), sal, new Date().toISOString()] });
    definirCookie(resposta, criarSessao(id));
    return resposta.status(201).json({ administrador: { id: id, email: email, nome: nome } });
  } catch (erro) {
    console.error("Falha ao criar o primeiro administrador:", erro.message);
    return responderErro(resposta, 503, "Não foi possível criar a conta. Confirma os serviços configurados e tenta novamente.");
  }
});

servidor.post("/api/auth/entrar", exigirOrigem, async function (pedido, resposta) {
  const email = String(pedido.body.email || "").trim().toLowerCase().slice(0, 254);
  const senha = String(pedido.body.senha || "");
  const enderecoIP = String(pedido.get("x-forwarded-for") || pedido.socket.remoteAddress || "desconhecido").split(",")[0].trim();
  const hashIP = crypto.createHmac("sha256", segredoSessao() || "local").update(enderecoIP).digest("hex");
  try {
    const base = await obterBase();
    const agora = Date.now();
    const tentativas = await base.execute({ sql: "SELECT COUNT(*) AS total FROM tentativas_login WHERE ip_hash = ? AND criado_em > ?", args: [hashIP, agora - 15 * 60 * 1000] });
    if (Number(tentativas.rows[0].total) >= 10) return responderErro(resposta, 429, "Demasiadas tentativas. Aguarda 15 minutos antes de voltar a tentar.");
    await base.execute({ sql: "INSERT INTO tentativas_login (ip_hash, criado_em) VALUES (?, ?)", args: [hashIP, agora] });
    const resultado = await base.execute({ sql: "SELECT id, email, nome, hash_senha, sal_senha FROM administradores WHERE email = ?", args: [email] });
    if (!resultado.rows.length || !senha) return responderErro(resposta, 401, "E-mail ou palavra-passe incorrectos.");
    const conta = resultado.rows[0];
    const resumo = await derivarChave(senha, conta.sal_senha, 64);
    const esperado = Buffer.from(conta.hash_senha, "hex");
    const recebido = Buffer.from(resumo);
    if (esperado.length !== recebido.length || !crypto.timingSafeEqual(esperado, recebido)) return responderErro(resposta, 401, "E-mail ou palavra-passe incorrectos.");
    definirCookie(resposta, criarSessao(conta.id));
    return resposta.json({ administrador: { id: conta.id, email: conta.email, nome: conta.nome } });
  } catch (erro) {
    console.error("Falha ao iniciar sessão:", erro.message);
    return responderErro(resposta, 503, "A gestão está temporariamente indisponível.");
  }
});

servidor.post("/api/auth/sair", exigirOrigem, function (pedido, resposta) {
  const seguro = process.env.NODE_ENV === "production" ? "; Secure" : "";
  resposta.setHeader("Set-Cookie", "sessao_portfolio=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0" + seguro);
  return resposta.json({ estado: "sessao terminada" });
});

servidor.get("/api/publico", async function (pedido, resposta) {
  try {
    const base = await obterBase();
    const perfil = await obterPerfil(base);
    const resultado = await base.execute("SELECT id, titulo, descricao, imagem_url AS imagem, texto_alternativo AS textoAlternativo, criado_em AS criadoEm FROM publicacoes ORDER BY criado_em DESC");
    return resposta.json({ perfil: perfil, publicacoes: resultado.rows });
  } catch (erro) {
    console.error("Falha ao ler conteúdo público:", erro.message);
    return responderErro(resposta, 503, "O conteúdo publicado está temporariamente indisponível.");
  }
});

servidor.get("/api/admin/eu", exigirAdministrador, function (pedido, resposta) {
  return resposta.json({ administrador: pedido.administrador });
});

servidor.put("/api/admin/perfil", exigirOrigem, exigirAdministrador, async function (pedido, resposta) {
  const nome = String(pedido.body.nome || "").trim().slice(0, 90);
  const titulo = String(pedido.body.titulo || "").trim().slice(0, 100);
  const descricao = String(pedido.body.descricao || "").trim().slice(0, 1000);
  const imagem = pedido.body.imagem ? validarEnderecoImagem(pedido.body.imagem) : "";
  if (!nome || !titulo || !descricao || (pedido.body.imagem && !imagem)) return responderErro(resposta, 400, "Revê o nome, o título, a descrição e o URL HTTPS da imagem.");
  try {
    const base = await obterBase();
    const perfil = Object.assign({}, await obterPerfil(base), { nome: nome, titulo: titulo, descricao: descricao, imagem: imagem });
    await base.execute({ sql: "INSERT INTO configuracoes (chave, valor, actualizado_em) VALUES (?, ?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, actualizado_em = excluded.actualizado_em", args: ["perfil", JSON.stringify(perfil), new Date().toISOString()] });
    return resposta.json({ perfil: perfil });
  } catch (erro) {
    console.error("Falha ao guardar perfil:", erro.message);
    return responderErro(resposta, 503, "Não foi possível guardar as alterações.");
  }
});

const carregarImagem = multer({ storage: multer.memoryStorage(), limits: { fileSize: tamanhoMaximoImagem, files: 1 } }).single("ficheiro");
servidor.post("/api/admin/imagem", exigirOrigem, exigirAdministrador, function (pedido, resposta, seguinte) {
  carregarImagem(pedido, resposta, async function (erro) {
    if (erro) return responderErro(resposta, erro.code === "LIMIT_FILE_SIZE" ? 413 : 400, "Escolhe uma imagem até 8 MB.");
    const ficheiro = pedido.file;
    if (!ficheiro) return responderErro(resposta, 400, "Selecciona uma imagem para carregar.");
    const extensoes = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
    const assinaturaValida = (ficheiro.mimetype === "image/png" && ficheiro.buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) || (ficheiro.mimetype === "image/jpeg" && ficheiro.buffer[0] === 255 && ficheiro.buffer[1] === 216 && ficheiro.buffer[2] === 255) || (ficheiro.mimetype === "image/webp" && ficheiro.buffer.toString("ascii", 0, 4) === "RIFF" && ficheiro.buffer.toString("ascii", 8, 12) === "WEBP");
    if (!extensoes[ficheiro.mimetype] || !assinaturaValida) return responderErro(resposta, 415, "Formato inválido. Usa JPEG, PNG ou WebP.");
    if (!process.env.BLOB_READ_WRITE_TOKEN) return responderErro(resposta, 503, "O armazenamento de imagens ainda não está ligado.");
    try {
      const resultado = await put("portfolio/publicacoes/" + crypto.randomUUID() + "." + extensoes[ficheiro.mimetype], ficheiro.buffer, { access: "public", contentType: ficheiro.mimetype, addRandomSuffix: false, token: process.env.BLOB_READ_WRITE_TOKEN });
      return resposta.status(201).json({ imagem: resultado.url });
    } catch (falha) {
      console.error("Falha no carregamento da imagem:", falha.message);
      return responderErro(resposta, 502, "Não foi possível guardar a imagem no serviço de ficheiros.");
    }
  });
});

servidor.post("/api/admin/publicacoes", exigirOrigem, exigirAdministrador, async function (pedido, resposta) {
  const titulo = String(pedido.body.titulo || "").trim().slice(0, 100);
  const descricao = String(pedido.body.descricao || "").trim().slice(0, 1000);
  const imagem = validarEnderecoImagem(String(pedido.body.imagem || "").trim());
  const textoAlternativo = String(pedido.body.textoAlternativo || titulo).trim().slice(0, 160);
  if (!titulo || !descricao || !imagem) return responderErro(resposta, 400, "Preenche o título, a descrição e um URL HTTPS válido para a imagem.");
  try {
    const base = await obterBase();
    const publicacao = { id: crypto.randomUUID(), titulo: titulo, descricao: descricao, imagem: imagem, textoAlternativo: textoAlternativo, criadoEm: new Date().toISOString() };
    await base.execute({ sql: "INSERT INTO publicacoes (id, titulo, descricao, imagem_url, texto_alternativo, criado_em) VALUES (?, ?, ?, ?, ?, ?)", args: [publicacao.id, publicacao.titulo, publicacao.descricao, publicacao.imagem, publicacao.textoAlternativo, publicacao.criadoEm] });
    return resposta.status(201).json({ publicacao: publicacao });
  } catch (erro) {
    console.error("Falha ao publicar:", erro.message);
    return responderErro(resposta, 503, "Não foi possível guardar esta publicação.");
  }
});

servidor.get("/api/admin/backup", exigirAdministrador, async function (pedido, resposta) {
  try {
    const base = await obterBase();
    const perfil = await obterPerfil(base);
    const resultado = await base.execute("SELECT id, titulo, descricao, imagem_url AS imagem, texto_alternativo AS textoAlternativo, criado_em AS criadoEm FROM publicacoes ORDER BY criado_em DESC");
    resposta.setHeader("Content-Type", "application/json; charset=utf-8");
    resposta.setHeader("Content-Disposition", 'attachment; filename="backup-portfolio-' + new Date().toISOString().slice(0, 10) + '.json"');
    return resposta.json({ versao: 1, exportadoEm: new Date().toISOString(), perfil: perfil, publicacoes: resultado.rows });
  } catch (erro) {
    console.error("Falha ao exportar backup:", erro.message);
    return responderErro(resposta, 503, "Não foi possível gerar a cópia de segurança.");
  }
});

servidor.delete("/api/admin/publicacoes/:id", exigirOrigem, exigirAdministrador, async function (pedido, resposta) {
  try {
    const base = await obterBase();
    const resultado = await base.execute({ sql: "DELETE FROM publicacoes WHERE id = ?", args: [String(pedido.params.id).slice(0, 64)] });
    if (!resultado.rowsAffected) return responderErro(resposta, 404, "Publicação não encontrada.");
    return resposta.status(204).end();
  } catch (erro) {
    console.error("Falha ao remover publicação:", erro.message);
    return responderErro(resposta, 503, "Não foi possível remover esta publicação.");
  }
});

servidor.use(function (erro, pedido, resposta, seguinte) {
  console.error("Erro não tratado na API:", erro.message);
  if (resposta.headersSent) return seguinte(erro);
  return responderErro(resposta, 400, "Pedido inválido.");
});

module.exports = servidor;
