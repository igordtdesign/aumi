/* Aumi — interações da página única. Sem dependências. */
(() => {
  const mobile = window.matchMedia("(max-width: 899px)");

  /* ---------- Âncoras internas sem # no endereço ---------- */
  // Ao recarregar, a página volta ao começo. Um # deixado no endereço por um
  // clique anterior fazia o navegador abrir direto no contato.
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (location.hash) {
    // Um link compartilhado com # ainda leva à seção uma vez; depois o # sai.
    const inicial = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    history.replaceState(history.state, "", location.pathname + location.search);
    if (inicial) {
      window.addEventListener("load", () => inicial.scrollIntoView({ block: "start", behavior: "instant" }), { once: true });
    }
  }

  const focavel = "a[href], button, input, select, textarea, summary, [tabindex]";
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href^="#"]');
    if (!link || link.hash.length < 2) return;
    const alvo = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!alvo) return;
    e.preventDefault();
    alvo.scrollIntoView({ block: "start" }); // segue o scroll-padding e o scroll suave do CSS
    if (!alvo.matches(focavel)) alvo.setAttribute("tabindex", "-1");
    alvo.focus({ preventScroll: true });
  });

  /* ---------- Menu no celular ---------- */
  const botaoMenu = document.querySelector(".menu__botao");
  const painel = document.getElementById("menu-principal");

  const abrirMenu = (abrir) => {
    botaoMenu.setAttribute("aria-expanded", String(abrir));
    painel.classList.toggle("aberto", abrir);
  };

  if (botaoMenu && painel) {
    botaoMenu.addEventListener("click", () => {
      abrirMenu(botaoMenu.getAttribute("aria-expanded") !== "true");
    });

    painel.addEventListener("click", (e) => {
      if (e.target.closest("a")) abrirMenu(false);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && botaoMenu.getAttribute("aria-expanded") === "true") {
        abrirMenu(false);
        botaoMenu.focus();
      }
    });

    document.addEventListener("click", (e) => {
      if (
        botaoMenu.getAttribute("aria-expanded") === "true" &&
        !e.target.closest(".topo")
      ) {
        abrirMenu(false);
      }
    });

    mobile.addEventListener("change", () => abrirMenu(false));
  }

  /* ---------- Patinhas de carregamento das fotos ---------- */
  // A foto cobre as patinhas assim que chega; depois disso elas saem da página
  // para a animação não continuar rodando escondida.
  document.querySelectorAll(".carregando").forEach((patas) => {
    const foto = patas.parentElement.querySelector("img");
    if (!foto) return;
    const pronto = () => patas.remove();
    if (foto.complete && foto.naturalWidth) pronto();
    else {
      foto.addEventListener("load", pronto, { once: true });
      foto.addEventListener("error", pronto, { once: true });
    }
  });

  /* ---------- Serviços: pilha de cards + sumário ---------- */
  const pilha = document.querySelector(".servicos__pilha");
  if (pilha) {
    const cartoes = [...pilha.querySelectorAll(".servico")];
    const atalhos = [...pilha.querySelectorAll(".indice__link")];
    const medida = (el, nome) => parseFloat(getComputedStyle(el).getPropertyValue(nome)) || 0;
    // Mesmo cálculo do "top" de .servico no CSS, mas para uma altura de topo
    // escolhida: o topo some ao descer e o "top" real fica em transição.
    const topoDoCartao = (i, alturaTopo) =>
      alturaTopo +
      medida(pilha, "--indice-altura") +
      0.75 * parseFloat(getComputedStyle(document.documentElement).fontSize) +
      i * medida(pilha, "--passo");
    const topoCheio = () => medida(document.documentElement, "--topo-cheio");

    // Todos os cards com a altura do maior: se um card de trás fosse mais alto
    // que o da frente, o fim da lista o empurraria para cima antes da hora e ele
    // sumiria atrás do sumário. Com alturas iguais, a pilha sai inteira, junta.
    // Empilhar só quando o card inteiro cabe na tela; senão, nada ficaria escondido.
    const conferirEspaco = () => {
      pilha.classList.remove("pilha--solta");
      pilha.style.removeProperty("--altura-cartao");
      const espaco = window.innerHeight - topoDoCartao(cartoes.length - 1, topoCheio()) - 16;
      const maisAlto = Math.max(...cartoes.map((c) => c.offsetHeight));
      const solta = maisAlto > espaco;
      pilha.classList.toggle("pilha--solta", solta);
      if (!solta) pilha.style.setProperty("--altura-cartao", `${maisAlto}px`);
    };

    const marcarAtalho = () => {
      const limite = window.innerHeight * 0.45;
      let ativo = 0;
      cartoes.forEach((c, i) => {
        if (c.getBoundingClientRect().top <= limite) ativo = i;
      });
      atalhos.forEach((a, i) => {
        if (i === ativo) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    };

    // Com cards grudados, o salto nativo da âncora erra o alvo ao voltar;
    // calculamos a posição em que o card chega ao topo da pilha.
    atalhos.forEach((a, i) => {
      a.addEventListener("click", (e) => {
        if (pilha.classList.contains("pilha--solta")) return;
        e.preventDefault();
        const alvo = cartoes[i];
        let posicao = alvo.parentElement.getBoundingClientRect().top + window.scrollY;
        for (let k = 1; k <= i; k++) {
          posicao += cartoes[k - 1].offsetHeight + parseFloat(getComputedStyle(cartoes[k]).marginTop);
        }
        // Descendo, o topo já terá sumido quando o card chegar; subindo, estará na tela.
        const descendo = posicao - topoDoCartao(i, topoCheio()) > window.scrollY;
        const alturaTopo = descendo ? 0 : topoCheio();
        window.scrollTo({ top: posicao - topoDoCartao(i, alturaTopo) + 2 });
        alvo.focus({ preventScroll: true });
      });
    });

    cartoes.forEach((c) => (c.tabIndex = -1));

    let pendente = false;
    window.addEventListener(
      "scroll",
      () => {
        if (pendente) return;
        pendente = true;
        requestAnimationFrame(() => {
          marcarAtalho();
          pendente = false;
        });
      },
      { passive: true }
    );
    window.addEventListener("resize", () => {
      conferirEspaco();
      marcarAtalho();
    });
    conferirEspaco();
    marcarAtalho();
    // as fontes mudam a altura dos cards quando terminam de carregar
    document.fonts?.ready.then(conferirEspaco);
  }

  /* ---------- Botões: hover líquido que segue o cursor ---------- */
  // A pílula vira uma mancha macia: cada canto ondula devagar e a forma se
  // inclina para o lado do cursor. A força entra e sai por uma curva suave,
  // então a mancha nasce da pílula parada e volta a ela sem pulo.
  const hoverLiquido = window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)");
  const emMovimento = new Set();
  let quadroBotoes = 0;
  let ultimoQuadro = 0;

  const suave = (p) => p * p * (3 - 2 * p);
  const limitar = (v) => Math.max(-1, Math.min(1, v));
  // Duas ondas lentas por raio, com fases diferentes, para a forma não se repetir.
  const onda = (t, i) => 0.6 * Math.sin(t * 1.7 + i * 1.9) + 0.4 * Math.sin(t * 1.05 + i * 2.7);

  const desenhar = (botao, e) => {
    const f = suave(e.progresso);
    const base = e.altura / 2;
    const h = [0, 1, 2, 3].map((i) => {
      // o lado em que está o cursor arredonda um pouco mais, como se a mancha fosse até ele
      const lado = i === 1 || i === 2 ? e.x : -e.x;
      return (base * (1 + f * (0.3 * onda(e.t, i) + 0.18 * lado))).toFixed(1);
    });
    const v = [4, 5, 6, 7].map((i) => (base * (1 - f * 0.14 * (0.5 + 0.5 * onda(e.t, i)))).toFixed(1));
    botao.style.setProperty("--forma", `${h.join("px ")}px / ${v.join("px ")}px`);
    botao.style.setProperty("--mancha-x", `${(e.x * 4 * f).toFixed(2)}px`);
    botao.style.setProperty("--mancha-y", `${(e.y * 2.5 * f).toFixed(2)}px`);
    botao.style.setProperty("--mancha-giro", `${(e.x * e.y * 1.6 * f + 0.6 * f * onda(e.t, 8)).toFixed(2)}deg`);
    botao.style.setProperty("--mancha-escala", (1 + 0.03 * f).toFixed(4));
    botao.style.translate = `${(e.x * 2 * f).toFixed(2)}px ${(e.y * 1.5 * f).toFixed(2)}px`;
  };

  const limparForma = (botao) => {
    ["--forma", "--mancha-x", "--mancha-y", "--mancha-giro", "--mancha-escala"].forEach((p) =>
      botao.style.removeProperty(p)
    );
    botao.style.translate = "";
  };

  const animarBotoes = (agora) => {
    const dt = ultimoQuadro ? Math.min(50, agora - ultimoQuadro) : 16;
    ultimoQuadro = agora;
    emMovimento.forEach((botao) => {
      const e = botao._mancha;
      // entra em ~0,6 s e sai em ~0,45 s, sempre a partir de onde estava
      e.progresso = e.dentro
        ? Math.min(1, e.progresso + dt / 600)
        : Math.max(0, e.progresso - dt / 450);
      const seguir = 1 - Math.exp(-dt / 140);
      e.x += (e.alvoX - e.x) * seguir;
      e.y += (e.alvoY - e.y) * seguir;
      e.t += dt / 1000;
      if (!e.dentro && e.progresso === 0) {
        limparForma(botao);
        emMovimento.delete(botao);
      } else {
        desenhar(botao, e);
      }
    });
    quadroBotoes = emMovimento.size ? requestAnimationFrame(animarBotoes) : 0;
    if (!quadroBotoes) ultimoQuadro = 0;
  };

  document.querySelectorAll(".botao").forEach((botao) => {
    const mirar = (ev) => {
      const r = botao.getBoundingClientRect();
      botao._mancha.alvoX = limitar(((ev.clientX - r.left) / r.width) * 2 - 1);
      botao._mancha.alvoY = limitar(((ev.clientY - r.top) / r.height) * 2 - 1);
    };
    botao.addEventListener("pointerenter", (ev) => {
      if (!hoverLiquido.matches || ev.pointerType === "touch") return;
      botao._mancha ??= { progresso: 0, x: 0, y: 0, alvoX: 0, alvoY: 0, t: Math.random() * 20 };
      botao._mancha.dentro = true;
      botao._mancha.altura = botao.offsetHeight;
      mirar(ev);
      emMovimento.add(botao);
      if (!quadroBotoes) quadroBotoes = requestAnimationFrame(animarBotoes);
    });
    botao.addEventListener("pointermove", (ev) => {
      if (botao._mancha?.dentro) mirar(ev);
    });
    botao.addEventListener("pointerleave", () => {
      if (!botao._mancha) return;
      botao._mancha.dentro = false;
      botao._mancha.alvoX = 0;
      botao._mancha.alvoY = 0;
    });
  });

  /* ---------- Pegadas no hero ---------- */
  // Com mouse: só no banner rosa e sem movimento reduzido. A cada ~44 px
  // percorridos aparece uma patinha, alternando os lados como passos de gato
  // e apontando para onde o cursor vai. Cada uma some sozinha em ~1,4 s.
  const banner = document.querySelector(".abertura__banner");
  const comMouse = window.matchMedia(
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
  );
  if (banner) {
    const passo = 44;
    const maximo = 14;
    let anterior = null;
    let percorrido = 0;
    let lado = 1;

    const carimbar = (x, y, angulo) => {
      const ns = "http://www.w3.org/2000/svg";
      const pegada = document.createElementNS(ns, "svg");
      const uso = document.createElementNS(ns, "use");
      uso.setAttribute("href", "#i-pata");
      pegada.appendChild(uso);
      pegada.setAttribute("class", "pegada");
      pegada.setAttribute("aria-hidden", "true");
      // desloca a patinha para um lado do caminho, como pata esquerda e direita
      const desvio = 7 * lado;
      lado = -lado;
      const px = x + Math.cos(angulo + Math.PI / 2) * desvio;
      const py = y + Math.sin(angulo + Math.PI / 2) * desvio;
      pegada.style.left = `${px.toFixed(1)}px`;
      pegada.style.top = `${py.toFixed(1)}px`;
      pegada.style.rotate = `${((angulo * 180) / Math.PI + 90).toFixed(1)}deg`;
      pegada.addEventListener("animationend", () => pegada.remove());
      banner.appendChild(pegada);
      const pegadas = banner.querySelectorAll(".pegada");
      if (pegadas.length > maximo) pegadas[0].remove();
    };

    banner.addEventListener("pointermove", (e) => {
      if (!comMouse.matches || e.pointerType !== "mouse") return;
      const r = banner.getBoundingClientRect();
      const ponto = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (!anterior) {
        anterior = ponto;
        return;
      }
      const dx = ponto.x - anterior.x;
      const dy = ponto.y - anterior.y;
      percorrido += Math.hypot(dx, dy);
      if (percorrido >= passo) {
        percorrido = 0;
        carimbar(ponto.x, ponto.y, Math.atan2(dy, dx));
      }
      anterior = ponto;
    });
    banner.addEventListener("pointerleave", () => {
      anterior = null;
      percorrido = 0;
    });

    // Sem cursor (celular, tablet): um gatinho invisível atravessa o banner
    // quando a página abre, e cada toque no banner começa uma nova caminhada.
    const semCursor = window.matchMedia(
      "(hover: none), (pointer: coarse)"
    );
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)");
    let caminhada = 0;
    const caminhar = (x, y, angulo, passos) => {
      clearInterval(caminhada);
      let andados = 0;
      caminhada = setInterval(() => {
        carimbar(x, y, angulo);
        andados++;
        angulo += (Math.random() - 0.5) * 0.3; // a trilha serpenteia um pouco
        x += Math.cos(angulo) * passo;
        y += Math.sin(angulo) * passo;
        const fora = x < -20 || y < -20 || x > banner.clientWidth + 20 || y > banner.clientHeight + 20;
        if (andados >= passos || fora) clearInterval(caminhada);
      }, 170);
    };

    if (semCursor.matches && !reduzido.matches) {
      // começa depois que a Mist termina de espiar
      setTimeout(() => {
        caminhar(-8, banner.clientHeight * 0.66, -0.12, Math.ceil(banner.clientWidth / passo) + 2);
      }, 1100);
    }

    banner.addEventListener("click", (e) => {
      if (!semCursor.matches || reduzido.matches) return;
      const r = banner.getBoundingClientRect();
      caminhar(e.clientX - r.left, e.clientY - r.top, Math.random() * Math.PI * 2, 7);
    });
  }

  /* ---------- Topo some ao rolar para baixo ---------- */
  // Sai de cena quando a página desce e volta assim que ela sobe. Fica na tela
  // no começo da página, com o menu aberto e quando o foco do teclado está nele.
  // Pequenos tremores de rolagem (menos de 8 px) não trocam o estado.
  const raiz = document.documentElement;
  const topo = document.querySelector(".topo");
  let referencia = window.scrollY;
  let topoPendente = false;
  const ajustarTopo = () => {
    topoPendente = false;
    const y = Math.max(0, window.scrollY);
    topo?.classList.toggle("rolou", y > 8);
    const menuAberto = botaoMenu?.getAttribute("aria-expanded") === "true";
    const focoNoTopo = topo?.contains(document.activeElement);
    if (y < 120 || menuAberto || focoNoTopo) {
      raiz.classList.remove("topo-oculto");
      referencia = y;
      return;
    }
    const delta = y - referencia;
    if (Math.abs(delta) < 8) return;
    raiz.classList.toggle("topo-oculto", delta > 0);
    referencia = y;
  };
  topo?.addEventListener("focusin", () => raiz.classList.remove("topo-oculto"));
  window.addEventListener(
    "scroll",
    () => {
      if (topoPendente) return;
      topoPendente = true;
      requestAnimationFrame(ajustarTopo);
    },
    { passive: true }
  );
  ajustarTopo();

  /* ---------- Dúvidas: abas por assunto ---------- */
  // Um assunto por vez deixa a lista curta. Setas, Home e End trocam de aba,
  // como no padrão de abas do WAI-ARIA. Sem JS, todos os grupos ficam visíveis.
  const listaAbas = document.querySelector(".duvidas__abas");
  if (listaAbas) {
    const abas = [...listaAbas.querySelectorAll(".aba")];
    const grupos = abas.map((a) => document.getElementById(a.dataset.grupo));
    listaAbas.hidden = false;
    listaAbas.setAttribute("role", "tablist");
    listaAbas.setAttribute("aria-label", "Assuntos das dúvidas");
    abas.forEach((aba, i) => {
      aba.setAttribute("role", "tab");
      aba.setAttribute("aria-controls", grupos[i].id);
      grupos[i].setAttribute("role", "tabpanel");
      grupos[i].setAttribute("aria-labelledby", aba.id);
    });

    // Os assuntos têm tamanhos diferentes (Atendimento tem uma pergunta a
    // mais). Ao trocar, o grupo novo parte da altura do anterior e chega na
    // sua, para a seção de contato não pular para cima ou para baixo.
    const movimento = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let ajuste = null;

    const ativar = (i, focar) => {
      const anterior = grupos.find((g) => !g.hidden);
      const alturaAntes = anterior && anterior !== grupos[i] ? anterior.offsetHeight : null;
      if (ajuste) ajuste.cancel();

      abas.forEach((aba, k) => {
        const ativa = k === i;
        aba.setAttribute("aria-selected", String(ativa));
        aba.tabIndex = ativa ? 0 : -1;
        grupos[k].hidden = !ativa;
      });
      if (focar) abas[i].focus();

      const novo = grupos[i];
      if (alturaAntes === null || !movimento.matches) return;
      const alturaDepois = novo.offsetHeight;
      if (alturaAntes === alturaDepois) return;
      novo.style.overflow = "hidden";
      const animacao = novo.animate(
        { height: [`${alturaAntes}px`, `${alturaDepois}px`] },
        { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
      // O aviso de cancelamento chega depois; não pode apagar uma troca mais nova.
      const soltar = () => {
        novo.style.overflow = "";
        if (ajuste === animacao) ajuste = null;
      };
      animacao.onfinish = soltar;
      animacao.oncancel = soltar;
      ajuste = animacao;
    };

    abas.forEach((aba, i) => aba.addEventListener("click", () => ativar(i)));
    listaAbas.addEventListener("keydown", (e) => {
      const i = abas.indexOf(document.activeElement);
      const destino = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: abas.length - 1 }[e.key];
      if (i < 0 || destino === undefined) return;
      e.preventDefault();
      ativar((destino + abas.length) % abas.length, true);
    });
    ativar(0);
  }

  /* ---------- Dúvidas: abrir e fechar com animação ---------- */
  // A pergunta cresce até o tamanho da resposta e a resposta aparece com um
  // leve deslize; ao fechar, ela se recolhe de volta. Funciona em qualquer
  // navegador (a transição de <details> só em CSS ainda é exclusiva do Chrome).
  // Uma resposta aberta por vez: o atributo name faz isso sem JS, mas fecharia
  // as outras de uma vez, sem animação, então aqui o script assume essa parte.
  // Com movimento reduzido, tudo abre e fecha na hora.
  const perguntas = [...document.querySelectorAll(".pergunta")];
  if (perguntas.length) {
    const movimento = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const curva = "cubic-bezier(0.22, 1, 0.36, 1)";
    const emCurso = new WeakMap();

    const resposta = (d) => d.querySelector(".pergunta__resposta");
    const alturaFechada = (d) =>
      d.querySelector("summary").offsetHeight + (d.offsetHeight - d.clientHeight);
    const aberta = (d) => d.open && !d.classList.contains("fechando");
    const naTela = (d) => d.getClientRects().length > 0;

    // Interrompe o que estiver rodando e devolve a altura daquele instante,
    // para um clique no meio da animação seguir do ponto onde ela estava.
    const parar = (d) => {
      const altura = d.offsetHeight;
      const anterior = emCurso.get(d);
      if (anterior) anterior.forEach((a) => a.cancel());
      emCurso.delete(d);
      d.style.overflow = "";
      return altura;
    };

    const abrir = (d) => {
      const inicio = parar(d);
      d.classList.remove("fechando");
      d.open = true;
      if (!movimento.matches || !naTela(d)) return;
      const fim = d.offsetHeight;
      d.style.overflow = "hidden";
      const altura = d.animate({ height: [`${inicio}px`, `${fim}px`] }, { duration: 380, easing: curva });
      const texto = resposta(d).animate(
        { opacity: [0, 1], transform: ["translateY(-8px)", "none"] },
        { duration: 320, delay: 70, easing: curva, fill: "backwards" }
      );
      altura.onfinish = () => {
        emCurso.delete(d);
        d.style.overflow = "";
      };
      emCurso.set(d, [altura, texto]);
    };

    const fechar = (d) => {
      const inicio = parar(d);
      if (!movimento.matches || !naTela(d)) {
        d.classList.remove("fechando");
        d.open = false;
        return;
      }
      d.classList.add("fechando");
      d.style.overflow = "hidden";
      const altura = d.animate(
        { height: [`${inicio}px`, `${alturaFechada(d)}px`] },
        { duration: 300, easing: curva }
      );
      const texto = resposta(d).animate(
        { opacity: [1, 0], transform: ["none", "translateY(-4px)"] },
        { duration: 180, easing: "ease-out", fill: "forwards" }
      );
      altura.onfinish = () => {
        d.open = false;
        d.classList.remove("fechando");
        texto.cancel();
        emCurso.delete(d);
        d.style.overflow = "";
      };
      emCurso.set(d, [altura, texto]);
    };

    const fecharOutras = (d) =>
      perguntas.forEach((outra) => {
        if (outra !== d && aberta(outra)) fechar(outra);
      });

    perguntas.forEach((d) => {
      d.removeAttribute("name");
      // Enter e espaço no resumo também chegam aqui como clique.
      d.querySelector("summary").addEventListener("click", (e) => {
        e.preventDefault();
        if (aberta(d)) {
          fechar(d);
        } else {
          fecharOutras(d);
          abrir(d);
        }
      });
      // Quando o navegador abre uma resposta sozinho (busca na página, por
      // exemplo), as outras fecham do mesmo jeito.
      d.addEventListener("toggle", () => {
        if (aberta(d)) fecharOutras(d);
      });
    });
  }

  /* ---------- Destaque da seção atual no menu ---------- */
  const links = new Map(
    [...document.querySelectorAll(".menu__link")].map((a) => [a.hash.slice(1), a])
  );
  // Seções sem item próprio no menu herdam o destaque de outra.
  const grupo = { valores: "sobre" };

  const marcarAtual = (id) => {
    const alvo = grupo[id] ?? id;
    links.forEach((a, chave) => {
      if (chave === alvo) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  };

  const observador = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (entrada.isIntersecting) marcarAtual(entrada.target.id);
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );

  document.querySelectorAll("main section[id]").forEach((s) => observador.observe(s));
})();
