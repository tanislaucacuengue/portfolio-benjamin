(function () {
  "use strict";

  const chaveRascunho = "portefolioBenjaminEtapaUm";
  const dadosBase = window.dadosPortfolio;
  const grelhaProjectos = document.getElementById("grelha-projectos");
  const filtros = document.querySelectorAll(".filtro-projecto");
  let observadorPrevisualizacoes = null;

  function lerRascunho() {
    try {
      return JSON.parse(localStorage.getItem(chaveRascunho) || "{}");
    } catch (erro) {
      return {};
    }
  }

  function textoSeguro(valor) {
    return String(valor || "").replace(/[&<>"']/g, function (caractere) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[caractere];
    });
  }

  function urlSegura(valor) {
    try {
      const endereco = new URL(valor);
      return endereco.protocol === "https:" ? endereco.href : "";
    } catch (erro) {
      return "";
    }
  }

  function carregarProjectos() {
    const rascunho = lerRascunho();
    const projectosRemovidos = Array.isArray(rascunho.projectosRemovidos) ? rascunho.projectosRemovidos : [];
    const projectosPersonalizados = Array.isArray(rascunho.projectos) ? rascunho.projectos : [];
    return dadosBase.projectos.filter(function (projecto) {
      return !projectosRemovidos.includes(projecto.id);
    }).concat(projectosPersonalizados);
  }

  function criarCapa(projecto) {
    const endereco = urlSegura(projecto.urlDemo);
    const classeCapa = textoSeguro(projecto.estiloCapa || "capa-personalizada");
    const base = '<div class="ilustracao-capa ' + classeCapa + '" aria-hidden="true"><div class="capa-barra"><i></i><i></i><i></i><span>pré-visualização</span></div><div class="capa-linhas"><b></b><b></b><b></b><b></b><b></b></div><div class="capa-selo">' + textoSeguro((projecto.etiquetas || ["WEB"])[0]) + '</div></div>';
    if (!endereco) return base;
    return '<div class="quadro-site">' + base + '<iframe data-src="' + textoSeguro(endereco) + '" title="Pré-visualização de ' + textoSeguro(projecto.titulo) + '" loading="lazy" sandbox="allow-forms allow-scripts allow-popups" referrerpolicy="no-referrer" tabindex="-1"></iframe><span class="selo-site-vivo"><i></i> SITE PUBLICADO</span></div>';
  }

  function criarCartao(projecto, indice) {
    const urlDemo = urlSegura(projecto.urlDemo);
    const urlRepositorio = urlSegura(projecto.urlRepositorio);
    const urlDestino = urlDemo || urlRepositorio;
    const rotuloCategoria = projecto.rotuloCategoria || (projecto.categoria || "projecto").replace("-", " ");
    const rotuloEstado = projecto.estado || (urlDemo ? "DEMO" : "CÓDIGO");
    const classeEstado = projecto.estado ? "estado-em-curso" : (urlDemo ? "estado-publicado" : "estado-codigo");
    const etiquetas = (projecto.etiquetas || []).map(function (etiqueta) {
      return '<span>' + textoSeguro(etiqueta) + '</span>';
    }).join("");
    const ligaRepositorio = urlRepositorio ? '<a class="ligacao-repositorio" href="' + textoSeguro(urlRepositorio) + '" target="_blank" rel="noopener noreferrer" aria-label="Ver o código de ' + textoSeguro(projecto.titulo) + '">Código <span aria-hidden="true">↗</span></a>' : "";
    return '<article class="cartao-projecto" data-categoria="' + textoSeguro(projecto.categoria || "outros") + '" data-revelar style="--atraso-cartao:' + Math.min(indice * 70, 350) + 'ms">' +
      '<a class="cartao-projecto-ligacao" href="' + textoSeguro(urlDestino) + '" target="_blank" rel="noopener noreferrer" aria-label="Abrir ' + textoSeguro(projecto.titulo) + (urlDemo ? "" : " no GitHub") + '">' +
      '<div class="cartao-capa">' + criarCapa(projecto) + '<span class="cartao-numero">' + String(indice + 1).padStart(2, "0") + '</span></div>' +
      '<div class="cartao-conteudo"><div class="cartao-meta"><span>' + textoSeguro(rotuloCategoria) + '</span><span class="' + classeEstado + '">' + textoSeguro(rotuloEstado) + '</span></div>' +
      '<h3>' + textoSeguro(projecto.titulo) + '</h3><p>' + textoSeguro(projecto.descricao) + '</p></div></a>' +
      '<div class="cartao-rodape"><div class="cartao-etiquetas">' + etiquetas + '</div>' + ligaRepositorio + '</div></article>';
  }

  function desenharProjectos(filtroActivo) {
    if (!grelhaProjectos) return;
    const projectos = carregarProjectos();
    const projectosFiltrados = filtroActivo && filtroActivo !== "todos" ? projectos.filter(function (projecto) {
      return projecto.categoria === filtroActivo;
    }) : projectos;
    grelhaProjectos.innerHTML = projectosFiltrados.map(criarCartao).join("");
    const contador = document.getElementById("contador-todos");
    if (contador) contador.textContent = String(projectos.length).padStart(2, "0");
    observarElementos();
    observarPrevisualizacoes();
  }

  function observarPrevisualizacoes() {
    if (observadorPrevisualizacoes) observadorPrevisualizacoes.disconnect();
    const quadros = document.querySelectorAll(".quadro-site iframe[data-src]");
    if (!quadros.length || !("IntersectionObserver" in window)) return;
    observadorPrevisualizacoes = new IntersectionObserver(function (entradas, instancia) {
      entradas.forEach(function (entrada) {
        if (!entrada.isIntersecting) return;
        const quadro = entrada.target;
        quadro.src = quadro.dataset.src;
        quadro.removeAttribute("data-src");
        instancia.unobserve(quadro);
      });
    }, { rootMargin: "240px 0px 240px 0px" });
    quadros.forEach(function (quadro) { observadorPrevisualizacoes.observe(quadro); });
  }

  function actualizarPerfil() {
    const rascunho = lerRascunho();
    const perfil = Object.assign({}, dadosBase.perfil, rascunho.perfil || {});
    const nomeCurto = (perfil.nome || dadosBase.perfil.nome).trim().split(/\s+/)[0];
    const tituloInicial = document.getElementById("nome-destaque");
    const descricaoInicial = document.getElementById("descricao-inicial");
    if (tituloInicial) tituloInicial.textContent = nomeCurto + ".";
    if (descricaoInicial && perfil.descricao) descricaoInicial.textContent = perfil.descricao;
    const redes = document.getElementById("lista-redes");
    const redesGuardadas = rascunho.redes || {};
    if (redes) {
      redes.innerHTML = dadosBase.redes.map(function (rede) {
        const endereco = urlSegura(redesGuardadas[rede.nome.toLowerCase()] || rede.url);
        const classe = endereco ? "ligacao-social" : "ligacao-social ligacao-social-pendente";
        const conteudo = '<span class="social-simbolo">' + textoSeguro(rede.icone) + '</span><span class="social-descricao"><strong>' + textoSeguro(rede.nome) + '</strong><small>' + textoSeguro(endereco ? (rede.nome === "GitHub" ? "@tanislaucacuengue" : "Abrir perfil") : rede.identificador) + '</small></span>' + (endereco ? '<span class="social-seta">↗</span>' : '<span class="social-estado">A CONFIGURAR</span>');
        return endereco ? '<a class="' + classe + '" href="' + textoSeguro(endereco) + '" target="_blank" rel="noopener noreferrer">' + conteudo + '</a>' : '<div class="' + classe + '" aria-label="' + textoSeguro(rede.nome + ": ligação por confirmar") + '">' + conteudo + '</div>';
      }).join("");
    }
  }

  function observarElementos() {
    const elementos = document.querySelectorAll("[data-revelar]:not(.visivel)");
    if (!("IntersectionObserver" in window)) {
      elementos.forEach(function (elemento) { elemento.classList.add("visivel"); });
      return;
    }
    const observador = new IntersectionObserver(function (entradas, instancia) {
      entradas.forEach(function (entrada) {
        if (entrada.isIntersecting) {
          entrada.target.classList.add("visivel");
          instancia.unobserve(entrada.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    elementos.forEach(function (elemento) {
      elemento.style.setProperty("--atraso-revelar", elemento.dataset.atraso || elemento.style.getPropertyValue("--atraso-cartao") || "0ms");
      observador.observe(elemento);
    });
  }

  function iniciarNavegacaoMovel() {
    const botao = document.getElementById("botao-menu");
    const navegacao = document.getElementById("navegacao-movel");
    if (!botao || !navegacao) return;
    botao.addEventListener("click", function () {
      const aberto = botao.getAttribute("aria-expanded") === "true";
      botao.setAttribute("aria-expanded", String(!aberto));
      botao.setAttribute("aria-label", aberto ? "Abrir navegação" : "Fechar navegação");
      navegacao.hidden = aberto;
    });
    navegacao.querySelectorAll("a").forEach(function (ligacao) {
      ligacao.addEventListener("click", function () {
        botao.setAttribute("aria-expanded", "false");
        navegacao.hidden = true;
      });
    });
  }

  function desenharPublicacoes(publicacoes) {
    const grelha = document.getElementById("grelha-publicacoes");
    if (!grelha) return;
    if (!Array.isArray(publicacoes) || publicacoes.length === 0) {
      grelha.innerHTML = '<p class="estado-publicacoes">Ainda não há publicações. As novas imagens e histórias aparecerão aqui.</p>';
      return;
    }
    grelha.innerHTML = publicacoes.map(function (publicacao) {
      const endereco = urlSegura(publicacao.imagem);
      if (!endereco) return "";
      let data = "";
      try { data = new Date(publicacao.criadoEm).toLocaleDateString("pt-PT", { day: "2-digit", month: "long", year: "numeric" }); } catch (erro) { data = ""; }
      return '<article class="cartao-publicacao"><img class="cartao-publicacao-imagem" src="' + textoSeguro(endereco) + '" alt="' + textoSeguro(publicacao.textoAlternativo || publicacao.titulo) + '" loading="lazy"><div class="cartao-publicacao-corpo"><time class="cartao-publicacao-data">' + textoSeguro(data) + '</time><h3>' + textoSeguro(publicacao.titulo) + '</h3><p>' + textoSeguro(publicacao.descricao) + '</p></div></article>';
    }).join("");
    if (!grelha.innerHTML.trim()) grelha.innerHTML = '<p class="estado-publicacoes">As imagens publicadas serão apresentadas aqui.</p>';
  }

  function carregarConteudoPersistente() {
    fetch("/api/publico", { headers: { "Accept": "application/json" }, cache: "no-store" })
      .then(function (resposta) {
        if (!resposta.ok) throw new Error("Conteúdo remoto indisponível");
        return resposta.json();
      })
      .then(function (conteudo) {
        const perfil = conteudo.perfil || {};
        const nomeCompleto = document.getElementById("nome-completo");
        const nomeDestaque = document.getElementById("nome-destaque");
        const descricaoInicial = document.getElementById("descricao-inicial");
        const descricaoSobre = document.getElementById("descricao-perfil-sobre");
        if (perfil.nome) {
          if (nomeCompleto) nomeCompleto.textContent = perfil.nome;
          if (nomeDestaque) nomeDestaque.textContent = perfil.nome.trim().split(/\s+/)[0] + ".";
        }
        if (perfil.descricao) {
          if (descricaoInicial) descricaoInicial.textContent = perfil.descricao;
          if (descricaoSobre) descricaoSobre.textContent = perfil.descricao;
        }
        desenharPublicacoes(conteudo.publicacoes);
      })
      .catch(function () {
        // O site continua a funcionar com os dados-base se a API remota estiver indisponível.
      });
  }

  filtros.forEach(function (botao) {
    botao.addEventListener("click", function () {
      filtros.forEach(function (filtro) {
        const activo = filtro === botao;
        filtro.classList.toggle("activo", activo);
        filtro.setAttribute("aria-pressed", String(activo));
      });
      desenharProjectos(botao.dataset.filtro);
    });
  });

  actualizarPerfil();
  desenharProjectos("todos");
  carregarConteudoPersistente();
  iniciarNavegacaoMovel();
  observarElementos();
  window.addEventListener("storage", function (evento) {
    if (evento.key === chaveRascunho) {
      actualizarPerfil();
      const filtroActivo = document.querySelector(".filtro-projecto.activo");
      desenharProjectos(filtroActivo ? filtroActivo.dataset.filtro : "todos");
    }
  });
})();
