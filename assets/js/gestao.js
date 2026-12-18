(function () {
  "use strict";

  var elemento = function (id) { return document.getElementById(id); };
  var caminho = window.location.pathname.replace(/\/+$/, "") || "/";
  var paginaConta = caminho.indexOf("/gestao/conta") === 0;
  var vistaConta = caminho.endsWith("/perfil") ? "perfil" : caminho.endsWith("/publicacoes") ? "publicacoes" : "inicio";
  var painelAutenticacao = elemento("painel-autenticacao");
  var formularioEntrar = elemento("formulario-entrar");
  var formularioConfigurar = elemento("formulario-configurar");
  var areaConta = elemento("area-conta");
  var mensagemGlobal = elemento("mensagem-global");
  var dadosConteudo = null;
  var chaveEmailAdministrador = "portfolio-benjamim.email-administrador";

  function pedirAPI(rota, opcoes) {
    var configuracao = Object.assign({ credentials: "same-origin", cache: "no-store", headers: { "Accept": "application/json" } }, opcoes || {});
    configuracao.headers = Object.assign({ "Accept": "application/json" }, configuracao.headers || {});
    return fetch(rota, configuracao).then(function (resposta) {
      return resposta.json().catch(function () { return {}; }).then(function (dados) {
        if (!resposta.ok) throw new Error(dados.erro || "O pedido não pôde ser concluído.");
        return dados;
      });
    });
  }

  function mensagem(id, texto, erro) {
    var campo = elemento(id);
    if (!campo) return;
    campo.textContent = texto;
    campo.classList.toggle("mensagem-erro", Boolean(erro));
  }

  function mostrarAviso(titulo, texto, erro) {
    if (!mensagemGlobal) return;
    mensagemGlobal.querySelector("strong").textContent = titulo;
    mensagemGlobal.querySelector("p").textContent = texto;
    mensagemGlobal.classList.toggle("aviso-etapa-erro", Boolean(erro));
    mensagemGlobal.hidden = false;
  }

  function mudarFormularioAuth(modo) {
    var configurar = modo === "configurar";
    formularioEntrar.hidden = configurar;
    formularioConfigurar.hidden = !configurar;
    formularioEntrar.setAttribute("aria-hidden", String(configurar));
    formularioConfigurar.setAttribute("aria-hidden", String(!configurar));
    elemento("aba-entrar").classList.toggle("activo", !configurar);
    elemento("aba-configurar").classList.toggle("activo", configurar);
    elemento("aba-entrar").setAttribute("aria-pressed", String(!configurar));
    elemento("aba-configurar").setAttribute("aria-pressed", String(configurar));
    elemento("titulo-autenticacao").textContent = configurar ? "Cria a tua conta de administrador" : "Entra na tua gestão";
    window.requestAnimationFrame(function () { (configurar ? formularioConfigurar : formularioEntrar).querySelector("input").focus(); });
  }

  function configurarRotasConta() {
    document.querySelectorAll("[data-rota-conta]").forEach(function (ligacao) {
      var activo = ligacao.dataset.rotaConta === vistaConta;
      ligacao.classList.toggle("activo", activo);
      ligacao.setAttribute("aria-current", activo ? "page" : "false");
    });
    document.querySelectorAll("[data-vista-conta]").forEach(function (vista) {
      var activo = vista.dataset.vistaConta === vistaConta;
      vista.hidden = !activo;
      vista.setAttribute("aria-hidden", String(!activo));
    });
  }

  function mostrarEntrada(permitirConfiguracao) {
    painelAutenticacao.hidden = false;
    areaConta.hidden = true;
    elemento("identidade-administrador").hidden = true;
    elemento("aviso-auth-indisponivel").hidden = true;
    elemento("abas-autenticacao").hidden = !permitirConfiguracao;
    elemento("etiqueta-autenticacao").textContent = permitirConfiguracao ? "PRIMEIRO ACESSO" : "SESSÃO PRIVADA";
    mudarFormularioAuth(permitirConfiguracao ? "configurar" : "entrar");
    if (!permitirConfiguracao) prepararLoginMemorizado();
  }

  function prepararLoginMemorizado() {
    var email = "";
    try { email = window.localStorage.getItem(chaveEmailAdministrador) || ""; } catch (erro) { email = ""; }
    var campo = elemento("email-entrar");
    var nota = elemento("email-lembrado");
    var botao = elemento("botao-entrar");
    if (!campo || !nota || !botao || !email) return;
    campo.value = email;
    nota.hidden = false;
    botao.innerHTML = "Iniciar sessão novamente <span aria-hidden=\"true\">↗</span>";
  }

  function memorizarEmail(email) {
    try { window.localStorage.setItem(chaveEmailAdministrador, email.trim().toLowerCase()); } catch (erro) { /* armazenamento local opcional */ }
  }

  function mostrarConta(administrador) {
    if (!paginaConta) {
      window.location.replace("/gestao/conta");
      return;
    }
    painelAutenticacao.hidden = true;
    areaConta.hidden = false;
    elemento("nome-conta-activa").textContent = administrador.nome;
    elemento("email-conta-activa").textContent = administrador.email;
    configurarRotasConta();
    carregarConteudoGestao();
  }

  function urlHTTPS(valor) {
    try {
      var endereco = new URL(valor);
      return endereco.protocol === "https:" && !endereco.username && !endereco.password ? endereco.href : "";
    } catch (erro) { return ""; }
  }

  function mostrarFotoPerfil(valor) {
    var imagem = elemento("imagem-perfil");
    if (!imagem) return;
    var valido = urlHTTPS(valor);
    imagem.src = valido;
    imagem.hidden = !valido;
    elemento("previsualizacao-perfil").querySelector("span").hidden = Boolean(valido);
  }

  function desenharPublicacoes(publicacoes) {
    elemento("numero-publicacoes").textContent = String(publicacoes.length).padStart(2, "0");
    var lista = elemento("lista-publicacoes-gestao");
    lista.replaceChildren();
    if (!publicacoes.length) {
      var vazio = document.createElement("p");
      vazio.className = "painel-texto";
      vazio.textContent = "Ainda não tens publicações. Quando publicares uma imagem, ela aparecerá aqui e na página inicial.";
      lista.append(vazio);
      return;
    }
    publicacoes.forEach(function (publicacao) {
      var linha = document.createElement("article");
      linha.className = "linha-publicacao-gestao";
      var imagem = document.createElement("img");
      imagem.className = "miniatura-publicacao";
      imagem.src = urlHTTPS(publicacao.imagem) || "";
      imagem.alt = publicacao.textoAlternativo || "";
      imagem.loading = "lazy";
      var texto = document.createElement("div");
      texto.className = "linha-projecto-descricao";
      var titulo = document.createElement("strong");
      titulo.textContent = publicacao.titulo;
      var descricao = document.createElement("span");
      descricao.textContent = publicacao.descricao;
      texto.append(titulo, descricao);
      var acao = document.createElement("button");
      acao.type = "button";
      acao.className = "botao botao-outline botao-pequeno";
      acao.textContent = "Remover";
      acao.addEventListener("click", function () { removerPublicacao(publicacao.id, publicacao.titulo); });
      linha.append(imagem, texto, acao);
      lista.append(linha);
    });
  }

  function carregarConteudoGestao() {
    return pedirAPI("/api/publico").then(function (dados) {
      dadosConteudo = dados;
      var perfil = dados.perfil || {};
      elemento("nome-perfil").value = perfil.nome || "";
      elemento("titulo-perfil").value = perfil.titulo || "";
      elemento("descricao-perfil").value = perfil.descricao || "";
      elemento("url-foto-perfil").value = perfil.imagem || "";
      mostrarFotoPerfil(perfil.imagem || "");
      desenharPublicacoes(dados.publicacoes || []);
      elemento("estado-armazenamento").textContent = perfil.imagem ? "ONLINE" : "A CONFIGURAR";
    }).catch(function (erro) { mostrarAviso("Não foi possível carregar o conteúdo", erro.message, true); });
  }

  function iniciar() {
    pedirAPI("/api/auth/estado").then(function (estado) {
      elemento("estado-conexao").innerHTML = "<i></i> BASE DE DADOS LIGADA";
      if (estado.sessao) return pedirAPI("/api/admin/eu").then(function (conta) { mostrarConta(conta.administrador); });
      if (paginaConta) {
        window.location.replace("/gestao?redirect=" + encodeURIComponent(caminho));
        return;
      }
      if (!estado.configurado && estado.permitirConfiguracao) {
        mostrarEntrada(true);
        mostrarAviso("Primeiro acesso seguro", "Cria a tua conta de administrador com o código inicial. O registo fica fechado depois desta primeira conta.", false);
      } else if (estado.configurado) {
        mostrarEntrada(false);
        mostrarAviso("Área protegida", "Inicia sessão com o teu e-mail e palavra-passe da tua conta de administrador.", false);
      } else {
        mostrarEntrada(false);
        elemento("aviso-auth-indisponivel").hidden = false;
        mostrarAviso("Falta concluir a configuração inicial", "A aplicação ainda precisa dos segredos de sessão e do código inicial de administrador.", true);
      }
    }).catch(function (erro) {
      elemento("estado-conexao").innerHTML = "<i></i> SERVIÇOS POR LIGAR";
      mostrarEntrada(false);
      elemento("aviso-auth-indisponivel").hidden = false;
      mostrarAviso("A gestão ainda não está ligada", erro.message + " O portfólio público continua disponível.", true);
    });
  }

  elemento("aba-entrar").addEventListener("click", function () { mudarFormularioAuth("entrar"); });
  elemento("aba-configurar").addEventListener("click", function () { mudarFormularioAuth("configurar"); });

  formularioEntrar.addEventListener("submit", function (evento) {
    evento.preventDefault();
    var botao = formularioEntrar.querySelector("button[type=submit]");
    botao.disabled = true;
    mensagem("mensagem-entrar", "A validar a tua sessão…", false);
    pedirAPI("/api/auth/entrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: elemento("email-entrar").value, senha: elemento("senha-entrar").value }) }).then(function (conta) {
      memorizarEmail(conta.administrador.email);
      var destino = new URLSearchParams(window.location.search).get("redirect");
      window.location.replace(destino && destino.indexOf("/gestao/conta") === 0 ? destino : "/gestao/conta");
    }).catch(function (erro) { mensagem("mensagem-entrar", erro.message, true); }).finally(function () { botao.disabled = false; });
  });

  formularioConfigurar.addEventListener("submit", function (evento) {
    evento.preventDefault();
    var botao = formularioConfigurar.querySelector("button[type=submit]");
    botao.disabled = true;
    mensagem("mensagem-configurar", "A criar a conta protegida…", false);
    pedirAPI("/api/auth/configurar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tokenConfiguracao: elemento("token-configuracao").value, nome: elemento("nome-administrador").value, email: elemento("email-configurar").value, senha: elemento("senha-configurar").value }) }).then(function () { memorizarEmail(elemento("email-configurar").value); window.location.replace("/gestao/conta"); }).catch(function (erro) { mensagem("mensagem-configurar", erro.message, true); }).finally(function () { botao.disabled = false; });
  });

  function terminarSessao() {
    var email = elemento("email-conta-activa").textContent || elemento("email-administrador-activo").textContent;
    if (email) memorizarEmail(email);
    pedirAPI("/api/auth/sair", { method: "POST" }).finally(function () { window.location.replace("/gestao"); });
  }
  elemento("botao-sair-conta").addEventListener("click", terminarSessao);
  elemento("botao-sair").addEventListener("click", terminarSessao);

  elemento("ficheiro-perfil").addEventListener("change", function (evento) {
    var ficheiro = evento.target.files && evento.target.files[0];
    if (!ficheiro) return;
    elemento("imagem-perfil").src = URL.createObjectURL(ficheiro);
    elemento("imagem-perfil").hidden = false;
    elemento("previsualizacao-perfil").querySelector("span").hidden = true;
    elemento("estado-ficheiro-perfil").textContent = ficheiro.name + " · " + Math.ceil(ficheiro.size / 1024) + " KB";
  });

  elemento("url-foto-perfil").addEventListener("input", function (evento) { if (!elemento("ficheiro-perfil").files.length) mostrarFotoPerfil(evento.target.value); });

  elemento("formulario-perfil").addEventListener("submit", function (evento) {
    evento.preventDefault();
    var botao = evento.currentTarget.querySelector("button[type=submit]");
    var ficheiro = elemento("ficheiro-perfil").files[0];
    botao.disabled = true;
    mensagem("mensagem-perfil", "A guardar…", false);
    var imagem = elemento("url-foto-perfil").value.trim();
    var carregamento = ficheiro ? (function () { var formulario = new FormData(); formulario.append("ficheiro", ficheiro); return pedirAPI("/api/admin/imagem", { method: "POST", body: formulario }).then(function (resultado) { return resultado.imagem; }); })() : Promise.resolve(imagem);
    carregamento.then(function (imagemFinal) {
      if (ficheiro) elemento("url-foto-perfil").value = imagemFinal;
      return pedirAPI("/api/admin/perfil", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nome: elemento("nome-perfil").value, titulo: elemento("titulo-perfil").value, descricao: elemento("descricao-perfil").value, imagem: imagemFinal }) });
    }).then(function () { mensagem("mensagem-perfil", "Perfil guardado e actualizado no portfólio.", false); mostrarFotoPerfil(elemento("url-foto-perfil").value); }).catch(function (erro) { mensagem("mensagem-perfil", erro.message, true); }).finally(function () { botao.disabled = false; });
  });

  elemento("ficheiro-publicacao").addEventListener("change", function (evento) { var ficheiro = evento.target.files && evento.target.files[0]; if (!ficheiro) return; elemento("previsualizacao-publicacao").hidden = false; elemento("imagem-previsualizacao").src = URL.createObjectURL(ficheiro); elemento("estado-carregamento").textContent = ficheiro.name + " · " + Math.ceil(ficheiro.size / 1024) + " KB"; });
  elemento("url-imagem-publicacao").addEventListener("input", function (evento) { var endereco = urlHTTPS(evento.target.value.trim()); elemento("previsualizacao-publicacao").hidden = !endereco; if (endereco) elemento("imagem-previsualizacao").src = endereco; });

  elemento("formulario-publicacao").addEventListener("submit", function (evento) {
    evento.preventDefault();
    var botao = evento.currentTarget.querySelector("button[type=submit]"), ficheiro = elemento("ficheiro-publicacao").files[0], imagem = elemento("url-imagem-publicacao").value.trim();
    botao.disabled = true; mensagem("mensagem-publicacao", "A preparar a publicação…", false);
    var carregamento = ficheiro ? (function () { var formulario = new FormData(); formulario.append("ficheiro", ficheiro); return pedirAPI("/api/admin/imagem", { method: "POST", body: formulario }).then(function (resultado) { return resultado.imagem; }); })() : Promise.resolve(imagem);
    carregamento.then(function (imagemFinal) { if (!urlHTTPS(imagemFinal)) throw new Error("Carrega uma imagem ou indica um URL HTTPS público válido."); return pedirAPI("/api/admin/publicacoes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ titulo: elemento("titulo-publicacao").value, descricao: elemento("descricao-publicacao").value, imagem: imagemFinal, textoAlternativo: elemento("texto-alternativo").value }) }); }).then(function () { mensagem("mensagem-publicacao", "Publicação online — já está disponível no portfólio.", false); evento.currentTarget.reset(); elemento("previsualizacao-publicacao").hidden = true; return carregarConteudoGestao(); }).catch(function (erro) { mensagem("mensagem-publicacao", erro.message, true); }).finally(function () { botao.disabled = false; });
  });

  function removerPublicacao(id, titulo) { if (!window.confirm("Queres remover a publicação “" + titulo + "” do portfólio?")) return; pedirAPI("/api/admin/publicacoes/" + encodeURIComponent(id), { method: "DELETE" }).then(carregarConteudoGestao).catch(function (erro) { mostrarAviso("Não foi possível remover a publicação", erro.message, true); }); }

  elemento("botao-backup").addEventListener("click", function () { var botao = elemento("botao-backup"); botao.disabled = true; mensagem("mensagem-backup", "A preparar o ficheiro de backup…", false); fetch("/api/admin/backup", { credentials: "same-origin", cache: "no-store" }).then(function (resposta) { if (!resposta.ok) throw new Error("Não foi possível descarregar o backup."); return resposta.blob(); }).then(function (ficheiro) { var endereco = URL.createObjectURL(ficheiro), ligacao = document.createElement("a"); ligacao.href = endereco; ligacao.download = "backup-portfolio-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.append(ligacao); ligacao.click(); ligacao.remove(); URL.revokeObjectURL(endereco); mensagem("mensagem-backup", "Backup descarregado. Guarda o JSON e os originais das imagens no teu Drive.", false); }).catch(function (erro) { mensagem("mensagem-backup", erro.message, true); }).finally(function () { botao.disabled = false; }); });

  iniciar();
})();
