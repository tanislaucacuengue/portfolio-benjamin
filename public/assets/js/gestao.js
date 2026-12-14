(function () {
  "use strict";

  const elemento = function (id) { return document.getElementById(id); };
  const painelAutenticacao = elemento("painel-autenticacao");
  const formularioEntrar = elemento("formulario-entrar");
  const formularioConfigurar = elemento("formulario-configurar");
  const espacoTrabalho = elemento("espaco-trabalho");
  const mensagemGlobal = elemento("mensagem-global");
  let estadoAutenticacao = null;

  async function pedirAPI(caminho, opcoes) {
    const resposta = await fetch(caminho, Object.assign({ credentials: "same-origin", headers: { "Accept": "application/json" } }, opcoes || {}));
    let dados = {};
    try { dados = await resposta.json(); } catch (erro) { dados = {}; }
    if (!resposta.ok) throw new Error(dados.erro || "O pedido não pôde ser concluído.");
    return dados;
  }

  function mensagem(id, texto, erro) {
    const campo = elemento(id);
    if (!campo) return;
    campo.textContent = texto;
    campo.classList.toggle("mensagem-erro", Boolean(erro));
  }

  function mostrarAviso(titulo, texto, erro) {
    mensagemGlobal.querySelector("strong").textContent = titulo;
    mensagemGlobal.querySelector("p").textContent = texto;
    mensagemGlobal.classList.toggle("aviso-etapa-erro", Boolean(erro));
    mensagemGlobal.hidden = false;
  }

  function alternarAutenticacao(modo) {
    const configuracao = modo === "configurar";
    formularioEntrar.hidden = configuracao;
    formularioConfigurar.hidden = !configuracao;
    elemento("aba-entrar").classList.toggle("activo", !configuracao);
    elemento("aba-configurar").classList.toggle("activo", configuracao);
    elemento("aba-entrar").setAttribute("aria-pressed", String(!configuracao));
    elemento("aba-configurar").setAttribute("aria-pressed", String(configuracao));
    elemento("titulo-autenticacao").textContent = configuracao ? "Cria a tua conta de administrador" : "Entra na tua gestão";
  }

  function mostrarFormularioAcesso(permitirConfiguracao) {
    elemento("aviso-auth-indisponivel").hidden = true;
    elemento("identidade-administrador").hidden = true;
    espacoTrabalho.hidden = true;
    painelAutenticacao.hidden = false;
    elemento("abas-autenticacao").hidden = !permitirConfiguracao;
    elemento("etiqueta-autenticacao").textContent = permitirConfiguracao ? "PRIMEIRO ACESSO" : "SESSÃO PRIVADA";
    if (permitirConfiguracao) {
      alternarAutenticacao("configurar");
      formularioEntrar.hidden = true;
      formularioConfigurar.hidden = false;
    } else {
      formularioConfigurar.hidden = true;
      formularioEntrar.hidden = false;
    }
  }

  function mostrarConta(administrador) {
    painelAutenticacao.hidden = false;
    elemento("aviso-auth-indisponivel").hidden = true;
    elemento("abas-autenticacao").hidden = true;
    formularioEntrar.hidden = true;
    formularioConfigurar.hidden = true;
    elemento("titulo-autenticacao").textContent = "A tua sessão está activa";
    elemento("etiqueta-autenticacao").textContent = "AUTENTICADO";
    elemento("identidade-administrador").hidden = false;
    elemento("nome-administrador-activo").textContent = administrador.nome;
    elemento("email-administrador-activo").textContent = administrador.email;
    espacoTrabalho.hidden = false;
    mostrarAviso("Sessão privada activa", "As alterações guardadas são publicadas no portfólio e ficam sincronizadas na base de dados remota.", false);
    carregarConteudoGestao();
  }

  function urlHTTPS(valor) {
    try {
      const endereco = new URL(valor);
      return endereco.protocol === "https:" && !endereco.username && !endereco.password ? endereco.href : "";
    } catch (erro) {
      return "";
    }
  }

  function desenharPublicacoes(publicacoes) {
    const lista = elemento("lista-publicacoes-gestao");
    elemento("numero-publicacoes").textContent = String(publicacoes.length).padStart(2, "0");
    lista.replaceChildren();
    if (!publicacoes.length) {
      const vazio = document.createElement("p");
      vazio.className = "painel-texto";
      vazio.textContent = "Ainda não tens publicações. Quando publicares uma imagem, ela aparecerá aqui e na página inicial.";
      lista.append(vazio);
      return;
    }
    publicacoes.forEach(function (publicacao) {
      const linha = document.createElement("article");
      linha.className = "linha-publicacao-gestao";
      const imagem = document.createElement("img");
      imagem.className = "miniatura-publicacao";
      imagem.src = urlHTTPS(publicacao.imagem) || "";
      imagem.alt = publicacao.textoAlternativo || "";
      imagem.loading = "lazy";
      const texto = document.createElement("div");
      texto.className = "linha-projecto-descricao";
      const titulo = document.createElement("strong");
      titulo.textContent = publicacao.titulo;
      const descricao = document.createElement("span");
      descricao.textContent = publicacao.descricao;
      texto.append(titulo, descricao);
      const acao = document.createElement("button");
      acao.type = "button";
      acao.className = "botao botao-outline botao-pequeno";
      acao.textContent = "Remover";
      acao.addEventListener("click", function () { removerPublicacao(publicacao.id, publicacao.titulo); });
      linha.append(imagem, texto, acao);
      lista.append(linha);
    });
  }

  async function carregarConteudoGestao() {
    try {
      const dados = await pedirAPI("/api/publico");
      const perfil = dados.perfil || {};
      elemento("nome-perfil").value = perfil.nome || "";
      elemento("titulo-perfil").value = perfil.titulo || "";
      elemento("descricao-perfil").value = perfil.descricao || "";
      elemento("url-foto-perfil").value = perfil.imagem || "";
      desenharPublicacoes(dados.publicacoes || []);
    } catch (erro) {
      mostrarAviso("Não foi possível carregar o conteúdo", erro.message, true);
    }
  }

  async function iniciar() {
    try {
      const estado = await pedirAPI("/api/auth/estado");
      estadoAutenticacao = estado;
      elemento("estado-conexao").innerHTML = "<i></i> BASE DE DADOS LIGADA";
      if (estado.sessao) {
        const conta = await pedirAPI("/api/admin/eu");
        mostrarConta(conta.administrador);
      } else if (!estado.configurado && estado.permitirConfiguracao) {
        mostrarFormularioAcesso(true);
        mostrarAviso("Primeiro acesso seguro", "Cria a tua conta de administrador com o código inicial. O registo fica fechado depois desta primeira conta.", false);
      } else if (estado.configurado) {
        mostrarFormularioAcesso(false);
        mostrarAviso("Área protegida", "Inicia sessão com o e-mail e palavra-passe da tua conta de administrador.", false);
      } else {
        painelAutenticacao.hidden = false;
        formularioEntrar.hidden = true;
        formularioConfigurar.hidden = true;
        elemento("abas-autenticacao").hidden = true;
        elemento("aviso-auth-indisponivel").hidden = false;
        mostrarAviso("Falta concluir a configuração inicial", "A aplicação ainda precisa da base remota, da chave de sessão e do código inicial de administrador. Não é possível criar uma conta até esses serviços estarem ligados.", true);
      }
    } catch (erro) {
      elemento("estado-conexao").innerHTML = "<i></i> SERVIÇOS POR LIGAR";
      painelAutenticacao.hidden = false;
      formularioEntrar.hidden = true;
      formularioConfigurar.hidden = true;
      elemento("abas-autenticacao").hidden = true;
      elemento("aviso-auth-indisponivel").hidden = false;
      mostrarAviso("A gestão ainda não está ligada", erro.message + " O portfólio público continua disponível; a área de gestão ficará activa depois de configurar os serviços remotos.", true);
    }
  }

  elemento("aba-entrar").addEventListener("click", function () { alternarAutenticacao("entrar"); });
  elemento("aba-configurar").addEventListener("click", function () { alternarAutenticacao("configurar"); });

  formularioEntrar.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const botao = formularioEntrar.querySelector("button[type=submit]");
    botao.disabled = true;
    mensagem("mensagem-entrar", "A validar a tua sessão…", false);
    try {
      const conta = await pedirAPI("/api/auth/entrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: elemento("email-entrar").value, senha: elemento("senha-entrar").value }) });
      mostrarConta(conta.administrador);
    } catch (erro) { mensagem("mensagem-entrar", erro.message, true); }
    finally { botao.disabled = false; }
  });

  formularioConfigurar.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const botao = formularioConfigurar.querySelector("button[type=submit]");
    botao.disabled = true;
    mensagem("mensagem-configurar", "A criar a conta protegida…", false);
    try {
      const conta = await pedirAPI("/api/auth/configurar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tokenConfiguracao: elemento("token-configuracao").value, nome: elemento("nome-administrador").value, email: elemento("email-configurar").value, senha: elemento("senha-configurar").value }) });
      mostrarConta(conta.administrador);
      formularioConfigurar.reset();
    } catch (erro) { mensagem("mensagem-configurar", erro.message, true); }
    finally { botao.disabled = false; }
  });

  elemento("botao-sair").addEventListener("click", async function () {
    try { await pedirAPI("/api/auth/sair", { method: "POST" }); }
    finally { window.location.reload(); }
  });

  elemento("formulario-perfil").addEventListener("submit", async function (evento) {
    evento.preventDefault();
    mensagem("mensagem-perfil", "A guardar…", false);
    const perfil = { nome: elemento("nome-perfil").value, titulo: elemento("titulo-perfil").value, descricao: elemento("descricao-perfil").value, imagem: elemento("url-foto-perfil").value };
    try {
      await pedirAPI("/api/admin/perfil", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(perfil) });
      mensagem("mensagem-perfil", "Perfil guardado e actualizado no portfólio.", false);
    } catch (erro) { mensagem("mensagem-perfil", erro.message, true); }
  });

  elemento("ficheiro-publicacao").addEventListener("change", function (evento) {
    const ficheiro = evento.target.files && evento.target.files[0];
    if (!ficheiro) return;
    const moldura = elemento("previsualizacao-publicacao");
    elemento("imagem-previsualizacao").src = URL.createObjectURL(ficheiro);
    moldura.hidden = false;
    elemento("estado-carregamento").textContent = ficheiro.name + " · " + Math.ceil(ficheiro.size / 1024) + " KB";
  });

  elemento("url-imagem-publicacao").addEventListener("input", function () {
    const endereco = urlHTTPS(elemento("url-imagem-publicacao").value.trim());
    if (!endereco) { elemento("previsualizacao-publicacao").hidden = true; return; }
    elemento("imagem-previsualizacao").src = endereco;
    elemento("previsualizacao-publicacao").hidden = false;
  });

  elemento("formulario-publicacao").addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const botao = evento.currentTarget.querySelector("button[type=submit]");
    const ficheiro = elemento("ficheiro-publicacao").files[0];
    let imagem = elemento("url-imagem-publicacao").value.trim();
    botao.disabled = true;
    mensagem("mensagem-publicacao", "A preparar a publicação…", false);
    try {
      if (ficheiro) {
        mensagem("mensagem-publicacao", "A carregar a imagem…", false);
        const formulario = new FormData();
        formulario.append("ficheiro", ficheiro);
        const resultadoImagem = await pedirAPI("/api/admin/imagem", { method: "POST", body: formulario });
        imagem = resultadoImagem.imagem;
      }
      if (!urlHTTPS(imagem)) throw new Error("Carrega uma imagem ou indica um URL HTTPS público válido.");
      const resultado = await pedirAPI("/api/admin/publicacoes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ titulo: elemento("titulo-publicacao").value, descricao: elemento("descricao-publicacao").value, imagem: imagem, textoAlternativo: elemento("texto-alternativo").value }) });
      mensagem("mensagem-publicacao", "Publicação online — já está disponível no portfólio.", false);
      evento.currentTarget.reset();
      elemento("previsualizacao-publicacao").hidden = true;
      elemento("estado-carregamento").textContent = "O carregamento directo activa-se quando o armazenamento de imagens estiver ligado.";
      await carregarConteudoGestao();
    } catch (erro) { mensagem("mensagem-publicacao", erro.message, true); }
    finally { botao.disabled = false; }
  });

  async function removerPublicacao(id, titulo) {
    if (!window.confirm("Queres remover a publicação “" + titulo + "” do portfólio?")) return;
    try {
      await pedirAPI("/api/admin/publicacoes/" + encodeURIComponent(id), { method: "DELETE" });
      await carregarConteudoGestao();
    } catch (erro) { mostrarAviso("Não foi possível remover a publicação", erro.message, true); }
  }

  elemento("botao-backup").addEventListener("click", async function () {
    const botao = elemento("botao-backup");
    botao.disabled = true;
    mensagem("mensagem-backup", "A preparar o ficheiro de backup…", false);
    try {
      const resposta = await fetch("/api/admin/backup", { credentials: "same-origin", cache: "no-store" });
      if (!resposta.ok) {
        let dados = {};
        try { dados = await resposta.json(); } catch (erro) { dados = {}; }
        throw new Error(dados.erro || "Não foi possível descarregar o backup.");
      }
      const ficheiro = await resposta.blob();
      const endereco = URL.createObjectURL(ficheiro);
      const ligacao = document.createElement("a");
      ligacao.href = endereco;
      ligacao.download = "backup-portfolio-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.append(ligacao);
      ligacao.click();
      ligacao.remove();
      URL.revokeObjectURL(endereco);
      mensagem("mensagem-backup", "Backup descarregado. Guarda o JSON e os originais das imagens no teu Drive.", false);
    } catch (erro) { mensagem("mensagem-backup", erro.message, true); }
    finally { botao.disabled = false; }
  });

  iniciar();
})();
