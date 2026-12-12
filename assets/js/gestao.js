(function () {
  "use strict";

  const chaveRascunho = "portefolioBenjaminEtapaUm";
  const dadosBase = window.dadosPortfolio;
  const formularioProjecto = document.getElementById("formulario-projecto");
  const entradaUrl = document.getElementById("url-projecto");
  const quadro = document.getElementById("quadro-previsualizacao");
  const moldura = document.getElementById("iframe-projecto");
  const mensagemProjecto = document.getElementById("mensagem-projecto");

  function lerRascunho() {
    try {
      return JSON.parse(localStorage.getItem(chaveRascunho) || "{}");
    } catch (erro) {
      return {};
    }
  }

  function guardarRascunho(rascunho) {
    try {
      localStorage.setItem(chaveRascunho, JSON.stringify(rascunho));
      return true;
    } catch (erro) {
      return false;
    }
  }

  function enderecoHTTPS(valor) {
    try {
      const endereco = new URL(valor);
      return endereco.protocol === "https:" ? endereco.href : "";
    } catch (erro) {
      return "";
    }
  }

  function mensagem(elemento, texto, erro) {
    elemento.textContent = texto;
    elemento.classList.toggle("mensagem-erro", Boolean(erro));
  }

  function mostrarPrevisualizacao() {
    const endereco = enderecoHTTPS(entradaUrl.value.trim());
    const vazio = document.getElementById("previsualizacao-vazia");
    if (!endereco) {
      moldura.hidden = true;
      moldura.removeAttribute("src");
      vazio.hidden = false;
      mensagem(mensagemProjecto, "Indica um URL público que comece por https://.", true);
      return;
    }
    moldura.src = endereco;
    moldura.hidden = false;
    vazio.hidden = true;
    quadro.classList.add("quadro-previsualizacao-activo");
    mensagem(mensagemProjecto, "A tentar carregar o site. Alguns projectos bloqueiam a incorporação; o cartão continuará a abrir o endereço original.", false);
  }

  function textoSeguro(valor) {
    return String(valor || "").replace(/[&<>"']/g, function (caractere) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[caractere];
    });
  }

  function removerProjecto(id) {
    const rascunho = lerRascunho();
    rascunho.projectos = (rascunho.projectos || []).filter(function (projecto) { return projecto.id !== id; });
    if (!guardarRascunho(rascunho)) {
      window.alert("Não foi possível guardar. O armazenamento local deste navegador pode estar cheio.");
      return;
    }
    desenharListaProjectos();
  }

  function desenharListaProjectos() {
    const rascunho = lerRascunho();
    const removidos = Array.isArray(rascunho.projectosRemovidos) ? rascunho.projectosRemovidos : [];
    const projectos = dadosBase.projectos.filter(function (projecto) { return !removidos.includes(projecto.id); }).concat(rascunho.projectos || []);
    const lista = document.getElementById("lista-projectos-gestao");
    document.getElementById("numero-projectos").textContent = String(projectos.length).padStart(2, "0");
    lista.innerHTML = projectos.map(function (projecto) {
      const origem = projecto.urlDemo || projecto.urlRepositorio || "";
      const criadoLocalmente = (rascunho.projectos || []).some(function (item) { return item.id === projecto.id; });
      return '<article class="linha-projecto-gestao"><div class="projecto-miniatura"><span>' + textoSeguro((projecto.etiquetas || ["WEB"])[0]) + '</span></div><div class="linha-projecto-descricao"><strong>' + textoSeguro(projecto.titulo) + '</strong><span>' + textoSeguro(projecto.categoria || "projecto") + (origem ? " · " + textoSeguro(new URL(origem).hostname) : "") + '</span></div><div class="linha-projecto-accoes">' + (origem ? '<a href="' + textoSeguro(origem) + '" target="_blank" rel="noopener noreferrer">Abrir ↗</a>' : "") + (criadoLocalmente ? '<button type="button" data-remover-projecto="' + textoSeguro(projecto.id) + '">Remover</button>' : '<span class="projecto-oficial">GitHub</span>') + '</div></article>';
    }).join("");
    lista.querySelectorAll("[data-remover-projecto]").forEach(function (botao) {
      botao.addEventListener("click", function () { removerProjecto(botao.dataset.removerProjecto); });
    });
  }

  document.getElementById("botao-previsualizar").addEventListener("click", mostrarPrevisualizacao);
  entradaUrl.addEventListener("keydown", function (evento) {
    if (evento.key === "Enter") {
      evento.preventDefault();
      mostrarPrevisualizacao();
    }
  });
  formularioProjecto.addEventListener("submit", function (evento) {
    evento.preventDefault();
    const dadosFormulario = new FormData(formularioProjecto);
    const endereco = enderecoHTTPS(String(dadosFormulario.get("url") || "").trim());
    const titulo = String(dadosFormulario.get("titulo") || "").trim();
    const repositorio = enderecoHTTPS(String(dadosFormulario.get("repositorio") || "").trim());
    if (!titulo || (!endereco && !repositorio)) {
      mensagem(mensagemProjecto, "Preenche o nome e pelo menos um URL HTTPS (site ou repositório).", true);
      return;
    }
    const rascunho = lerRascunho();
    if (!Array.isArray(rascunho.projectos)) rascunho.projectos = [];
    rascunho.projectos.unshift({
      id: "rascunho-" + Date.now(),
      titulo: titulo,
      categoria: String(dadosFormulario.get("categoria") || "outros"),
      etiquetas: [String(dadosFormulario.get("categoria") || "web"), "Novo"],
      descricao: String(dadosFormulario.get("descricao") || "Projecto adicionado no protótipo local.").trim(),
      urlDemo: endereco,
      urlRepositorio: repositorio,
      destaque: false,
      estiloCapa: "capa-personalizada"
    });
    if (!guardarRascunho(rascunho)) {
      mensagem(mensagemProjecto, "O navegador não conseguiu guardar o rascunho. Tenta reduzir o tamanho de outros dados locais.", true);
      return;
    }
    formularioProjecto.reset();
    moldura.hidden = true;
    moldura.removeAttribute("src");
    document.getElementById("previsualizacao-vazia").hidden = false;
    quadro.classList.remove("quadro-previsualizacao-activo");
    mensagem(mensagemProjecto, "Projecto guardado neste navegador. Abre o portfólio para veres o cartão. Não foi publicado.", false);
    desenharListaProjectos();
  });

  document.getElementById("formulario-perfil").addEventListener("submit", function (evento) {
    evento.preventDefault();
    const rascunho = lerRascunho();
    rascunho.perfil = {
      nome: document.getElementById("nome-perfil").value.trim(),
      titulo: document.getElementById("titulo-perfil").value.trim(),
      descricao: document.getElementById("descricao-perfil").value.trim()
    };
    if (!guardarRascunho(rascunho)) {
      mensagem(document.getElementById("mensagem-perfil"), "Não foi possível guardar neste navegador.", true);
      return;
    }
    mensagem(document.getElementById("mensagem-perfil"), "Rascunho guardado localmente. Não foi publicado.", false);
  });

  document.getElementById("formulario-redes").addEventListener("submit", function (evento) {
    evento.preventDefault();
    const redes = {
      github: enderecoHTTPS(document.getElementById("url-github").value.trim()),
      instagram: enderecoHTTPS(document.getElementById("url-instagram").value.trim()),
      youtube: enderecoHTTPS(document.getElementById("url-youtube").value.trim()),
      facebook: enderecoHTTPS(document.getElementById("url-facebook").value.trim())
    };
    if (Object.keys(redes).some(function (nome) {
      const entrada = document.getElementById("url-" + nome);
      return entrada.value.trim() && !redes[nome];
    })) {
      mensagem(document.getElementById("mensagem-redes"), "Os endereços preenchidos têm de começar por https://.", true);
      return;
    }
    const rascunho = lerRascunho();
    rascunho.redes = redes;
    if (!guardarRascunho(rascunho)) {
      mensagem(document.getElementById("mensagem-redes"), "Não foi possível guardar neste navegador.", true);
      return;
    }
    mensagem(document.getElementById("mensagem-redes"), "Links guardados neste navegador. As ligações globais serão activadas na Etapa 2.", false);
  });

  document.getElementById("imagem-perfil").addEventListener("change", function (evento) {
    const ficheiro = evento.target.files && evento.target.files[0];
    if (!ficheiro || !ficheiro.type.startsWith("image/")) return;
    const leitor = new FileReader();
    leitor.addEventListener("load", function () {
      const previsualizacao = document.getElementById("foto-previsualizacao");
      previsualizacao.innerHTML = '<img src="' + leitor.result + '" alt="Pré-visualização da imagem de perfil">';
    });
    leitor.readAsDataURL(ficheiro);
  });

  desenharListaProjectos();
})();
