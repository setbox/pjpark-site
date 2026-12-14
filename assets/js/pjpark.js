/* PJ Park - comportamento comum a todas as páginas:
   menu móvel, análise (Google Analytics, Google Ads, pixel da Meta, Clarity e Contentsquare) e abertura da FAQ pela âncora. */

(function () {

  /* ---------- menu móvel ---------- */

  var botao = document.getElementById('menu-botao');
  var menu = document.getElementById('menu-movel');

  function definirMenu(aberto) {
    menu.setAttribute('data-aberto', String(aberto));
    botao.setAttribute('aria-expanded', String(aberto));
    botao.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
  }

  if (botao && menu) {
    botao.addEventListener('click', function () {
      definirMenu(menu.getAttribute('data-aberto') !== 'true');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.getAttribute('data-aberto') === 'true') {
        definirMenu(false);
        botao.focus();
      }
    });
  }

  /* ---------- FAQ: a âncora abre a pergunta fechada ---------- */

  function abrirAncora() {
    if (!location.hash) return;
    var alvo = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    var detalhe = alvo && alvo.closest('details');
    if (detalhe) {
      detalhe.open = true;
      alvo.scrollIntoView();
    }
  }

  abrirAncora();
  window.addEventListener('hashchange', abrirAncora);

  /* ---------- análise, Google Ads, Clarity e Contentsquare ---------- */

  var GOOGLE_ANALYTICS = 'G-B2R2E3B8TT';
  var GOOGLE_ADS = 'AW-18634759481';
  var META_PIXEL = '1440806807824381';

  function dominioPjpark() {
    return /(^|\.)pjpark\.com\.br$/.test(location.hostname) ? '; domain=.pjpark.com.br' : '';
  }

  function carregarGoogle() {
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted'
    });
    gtag('js', new Date());
    gtag('config', GOOGLE_ANALYTICS);
    gtag('config', GOOGLE_ADS);
    var ga = document.createElement('script');
    ga.async = true;
    ga.src = 'https://www.googletagmanager.com/gtag/js?id=' + GOOGLE_ANALYTICS;
    document.head.appendChild(ga);
  }

  function carregarPixelMeta() {
    (function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = true; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', META_PIXEL);
    window.fbq('track', 'PageView');
    if (document.body.hasAttribute('data-checklist-pedido')) window.fbq('track', 'Lead');
  }

  function carregarAnalise() {
    carregarGoogle();
    carregarPixelMeta();
    var cs = document.createElement('script');
    cs.defer = true;
    cs.src = 'https://t.contentsquare.net/uxa/ad43e56ead802.js';
    document.head.appendChild(cs);

    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', 'ythvsgjalt');
  }

  var COOKIE_ORIGEM = 'pjpark_origem';
  var CAMPOS_ORIGEM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'vclid', 'gclid', 'fbclid'];
  var FORMATO_CLIQUE = /^[\w-]{1,255}$/;
  var FORMATO_ORIGEM = {
    vclid: /^[\w-]{1,64}$/,
    gclid: FORMATO_CLIQUE,
    fbclid: FORMATO_CLIQUE
  };

  function temOrigem() {
    return document.cookie.split('; ').some(function (cookie) {
      return cookie.indexOf(COOKIE_ORIGEM + '=') === 0;
    });
  }

  function gravarOrigem() {
    if (temOrigem()) return;
    var busca = new URLSearchParams(location.search);
    var campos = CAMPOS_ORIGEM.filter(function (campo) {
      var formato = FORMATO_ORIGEM[campo] || /^[\w.-]{1,100}$/;
      return formato.test(busca.get(campo) || '');
    }).map(function (campo) {
      return campo + '=' + busca.get(campo);
    });
    if (!campos.length) return;
    document.cookie = COOKIE_ORIGEM + '=' + campos.join('&') + '; path=/; max-age=2592000; samesite=lax' +
      dominioPjpark() + (location.protocol === 'https:' ? '; secure' : '');
  }

  gravarOrigem();
  carregarAnalise();

  function enviarEvento(nome, origem) {
    if (!window.dataLayer) return;
    function gtag() { window.dataLayer.push(arguments); }
    gtag('event', nome, { origem: origem });
  }

  document.addEventListener('click', function (e) {
    var convite = e.target.closest('[data-convite]');
    if (convite && e.target.closest('a')) enviarEvento('checklist_clique', convite.getAttribute('data-convite'));
  });

  var conviteVisto = false;
  var conviteBlog = document.querySelector('.convite[data-convite]');
  if (conviteBlog && 'IntersectionObserver' in window) {
    var observador = new IntersectionObserver(function (entradas) {
      if (!entradas[0].isIntersecting) return;
      conviteVisto = true;
      enviarEvento('checklist_visto', conviteBlog.getAttribute('data-convite'));
      observador.disconnect();
    }, { threshold: 0.5 });
    observador.observe(conviteBlog);
  }

  var CHAVE_CARTAO = 'pjpark-cartao-checklist';
  var PAUSA_CARTAO = 2592000000;
  var ESPERA_CARTAO = 30000;

  function guardarCartao(valor) {
    try {
      localStorage.setItem(CHAVE_CARTAO, valor);
      return true;
    } catch (e) {
      return false;
    }
  }

  function cartaoLiberado() {
    try {
      var guardado = localStorage.getItem(CHAVE_CARTAO);
      if (guardado === 'pedido') return false;
      return !guardado || Date.now() - Number(guardado) > PAUSA_CARTAO;
    } catch (e) {
      return false;
    }
  }

  if (document.body.hasAttribute('data-checklist-pedido')) guardarCartao('pedido');

  function prepararCartao() {
    var chegada = Date.now();
    var meioLido = false;
    var encerrado = false;
    var prosa = document.querySelector('.prosa');
    var desktop = window.matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)');

    function medirLeitura() {
      var area = prosa.getBoundingClientRect();
      if (area.top + area.height / 2 <= window.innerHeight) meioLido = true;
    }

    function aoSair(e) {
      if (e.relatedTarget || e.clientY > 0) return;
      if (encerrado || !meioLido || conviteVisto || !desktop.matches) return;
      if (Date.now() - chegada < ESPERA_CARTAO) return;
      if (menu && menu.getAttribute('data-aberto') === 'true') return;
      encerrado = true;
      if (cartaoLiberado() && guardarCartao(String(Date.now()))) mostrarCartao();
    }

    window.addEventListener('scroll', medirLeitura, { passive: true });
    document.addEventListener('mouseout', aoSair);
    document.addEventListener('click', function (e) {
      if (e.target.closest('a[href^="https://app.pjpark.com.br"]')) encerrado = true;
    });
    medirLeitura();
  }

  function mostrarCartao() {
    var endereco = new URL(conviteBlog.querySelector('a').href);
    endereco.searchParams.set('origem', 'saida');
    var cartao = document.createElement('aside');
    cartao.className = 'cartao-saida';
    cartao.setAttribute('aria-label', 'Convite para o checklist do CNPJ parado');
    cartao.setAttribute('data-convite', 'saida');
    cartao.innerHTML =
      '<button type="button" class="cartao-saida__fechar" data-fechar aria-label="Fechar">&times;</button>' +
      '<p class="cartao-saida__titulo">Antes de ir, veja como está a sua empresa</p>' +
      '<p class="cartao-saida__texto">Oito passos para descobrir. Os três primeiros são grátis e não pedem senha.</p>' +
      '<div class="acoes">' +
      '<a class="botao botao--sinal">Ver o checklist</a>' +
      '<button type="button" class="botao botao--linha" data-fechar>Agora não</button>' +
      '</div>';
    cartao.querySelector('a').href = endereco.href;

    function fechar() {
      cartao.remove();
      document.removeEventListener('keydown', aoTeclar);
    }

    function aoTeclar(e) {
      if (e.key === 'Escape') fechar();
    }

    cartao.addEventListener('click', function (e) {
      if (e.target.closest('[data-fechar]')) fechar();
    });
    document.addEventListener('keydown', aoTeclar);
    document.body.appendChild(cartao);
    enviarEvento('checklist_visto', 'saida');
  }

  if (conviteBlog && conviteBlog.hasAttribute('data-saida') && cartaoLiberado()) prepararCartao();
})();
