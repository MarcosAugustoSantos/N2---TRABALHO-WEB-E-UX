/* ═══════════════════════════════════════════════════════════════
   Lumina Tech — lumina-enhancements.js
   Pacote de melhorias de alta prioridade:
     1. Smooth scroll com offset do header fixo
     2. Validação de formulário em tempo real + máscara de telefone
     3. Efeito typewriter no hero
     4. Parallax leve no hero background
   ═══════════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {

  /* ─────────────────────────────────────────────────────────────
     1. SMOOTH SCROLL COM OFFSET
     Problema original: o scroll nativo pula bruscamente e o
     header fixo (~72px) cobre o início da seção de destino.
     Solução: intercepta todos os cliques em âncoras internas e
     rola manualmente com compensação dinâmica do header.
  ───────────────────────────────────────────────────────────── */
  const nav = document.getElementById('nav');

  function getNavHeight() {
    return nav ? nav.getBoundingClientRect().height : 80;
  }

  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', e => {
      const href = anchor.getAttribute('href');
      if (href === '#') return; // ignora links sem alvo

      const target = document.querySelector(href);
      if (!target) return;

      e.preventDefault();

      const offset = getNavHeight() + 16; // 16px de respiro extra
      const top = target.getBoundingClientRect().top + window.scrollY - offset;

      window.scrollTo({ top, behavior: 'smooth' });

      // Fecha o menu mobile caso esteja aberto
      const mobileMenu = document.getElementById('mobileMenu');
      const hamburger  = document.getElementById('hamburger');
      if (mobileMenu && mobileMenu.classList.contains('open')) {
        mobileMenu.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    });
  });


  /* ─────────────────────────────────────────────────────────────
     2. VALIDAÇÃO EM TEMPO REAL + MÁSCARA DE TELEFONE
     - Máscara automática: (XX) XXXXX-XXXX enquanto digita
     - Validação de e-mail com regex ao sair do campo (blur)
     - Feedback visual: borda verde (válido) / vermelha (inválido)
     - Mensagem de erro acessível sob cada campo
     - Bloqueia envio se houver campos inválidos
  ───────────────────────────────────────────────────────────── */

  /* ── Máscara de telefone ── */
  const phoneInput = document.getElementById('telefone');
  if (phoneInput) {
    phoneInput.addEventListener('input', e => {
      let v = e.target.value.replace(/\D/g, '').slice(0, 11);
      if (v.length > 6) {
        v = `(${v.slice(0,2)}) ${v.slice(2,7)}-${v.slice(7)}`;
      } else if (v.length > 2) {
        v = `(${v.slice(0,2)}) ${v.slice(2)}`;
      } else if (v.length > 0) {
        v = `(${v}`;
      }
      e.target.value = v;
    });
  }

  /* ── Helpers de feedback visual ── */
  function setFieldState(input, isValid, message = '') {
    // Remove estado anterior
    input.style.borderColor = '';
    input.style.boxShadow   = '';

    // Remove mensagem de erro anterior, se houver
    const existing = input.parentElement.querySelector('.field-error');
    if (existing) existing.remove();

    if (isValid === true) {
      input.style.borderColor = '#27c97f';
      input.style.boxShadow   = '0 0 0 3px rgba(39,201,127,.08)';
    } else if (isValid === false) {
      input.style.borderColor = '#e05252';
      input.style.boxShadow   = '0 0 0 3px rgba(224,82,82,.08)';

      if (message) {
        const err = document.createElement('span');
        err.className   = 'field-error';
        err.textContent = message;
        err.setAttribute('role', 'alert');
        err.style.cssText = 'display:block;font-size:11px;color:#e05252;margin-top:5px;letter-spacing:.03em;';
        input.parentElement.appendChild(err);
      }
    }
  }

  /* ── Validadores por tipo ── */
  const validators = {
    nome(v)     { return v.trim().length >= 3; },
    telefone(v) { return v.replace(/\D/g, '').length >= 10; },
    email(v)    { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()); },
    tipo(v)     { return v !== ''; },
    conta(v)    { return v !== ''; },
    cidade(v)   { return v.trim().length >= 2; },
  };

  const errorMessages = {
    nome:      'Informe seu nome completo (mínimo 3 letras).',
    telefone:  'Telefone inválido. Use o formato (XX) XXXXX-XXXX.',
    email:     'Informe um e-mail válido.',
    tipo:      'Selecione o tipo de imóvel.',
    conta:     'Selecione o valor médio da conta.',
    cidade:    'Informe a cidade.',
  };

  /* ── Aplica listeners de blur e input nos campos do form ── */
  const form = document.getElementById('lumina-form');
  if (form) {
    Object.keys(validators).forEach(name => {
      const field = form.elements[name];
      if (!field) return;

      // Valida ao sair do campo
      field.addEventListener('blur', () => {
        const valid = validators[name](field.value);
        setFieldState(field, valid, valid ? '' : errorMessages[name]);
      });

      // Limpa erro enquanto o usuário digita/seleciona
      field.addEventListener(field.tagName === 'SELECT' ? 'change' : 'input', () => {
        if (validators[name](field.value)) {
          setFieldState(field, true);
        }
      });
    });

    /* ── Intercepta o submit para validação completa ── */
    form.addEventListener('submit', e => {
      e.preventDefault(); // Sempre previne; re-dispara se tudo OK

      let allValid = true;

      Object.keys(validators).forEach(name => {
        const field = form.elements[name];
        if (!field) return;
        const valid = validators[name](field.value);
        setFieldState(field, valid, valid ? '' : errorMessages[name]);
        if (!valid) allValid = false;
      });

      // Verifica checkbox LGPD
      const lgpd = form.elements['lgpd'];
      if (lgpd && !lgpd.checked) {
        allValid = false;
        const existing = lgpd.parentElement.querySelector('.field-error');
        if (!existing) {
          const err = document.createElement('span');
          err.className   = 'field-error';
          err.textContent = 'Você precisa aceitar a Política de Privacidade.';
          err.setAttribute('role', 'alert');
          err.style.cssText = 'display:block;font-size:11px;color:#e05252;margin-top:5px;';
          lgpd.parentElement.appendChild(err);
        }
      }

      if (!allValid) {
        // Foca no primeiro campo inválido
        const firstInvalid = form.querySelector('[style*="e05252"]');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      // Tudo válido — feedback de sucesso
      const btn = form.querySelector('.form-submit');
      btn.disabled = true;
      btn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M3 8l3.5 3.5L13 4" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Solicitação enviada!
      `;
      btn.style.background = '#27c97f';

      // Dispara evento customizado (compatível com o código original)
      const data = Object.fromEntries(new FormData(form).entries());
      form.dispatchEvent(new CustomEvent('lumina:form-submit', { bubbles: true, detail: data }));
    });
  }


  /* ─────────────────────────────────────────────────────────────
     3. EFEITO TYPEWRITER NO HERO
     Anima a tag "Inovação em Energia Solar" (hero-eyebrow span.label)
     apagando e re-escrevendo frases alternadas com cursor piscante.
     Frases escolhidas para reforçar o pitch da Lumina.
  ───────────────────────────────────────────────────────────── */
  const typewriterEl = document.querySelector('.hero-eyebrow .label');

  if (typewriterEl) {
    const phrases = [
      'Inovação em Energia Solar',
      'Monitoramento em Tempo Real',
      'Retorno em até 36 Meses',
      'Tecnologia PERC de Última Geração',
    ];

    // Adiciona cursor piscante via CSS inline (evita alterar style.css)
    const style = document.createElement('style');
    style.textContent = `
      .tw-cursor {
        display: inline-block;
        width: 1px;
        height: .85em;
        background: var(--gold, #c8922a);
        margin-left: 2px;
        vertical-align: middle;
        animation: twBlink .7s step-end infinite;
      }
      @keyframes twBlink {
        0%, 100% { opacity: 1; }
        50%       { opacity: 0; }
      }
    `;
    document.head.appendChild(style);

    const cursor = document.createElement('span');
    cursor.className    = 'tw-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    typewriterEl.appendChild(cursor);

    let phraseIndex = 0;
    let charIndex   = 0;
    let isDeleting  = false;

    const TYPING_SPEED  = 60;   // ms por caractere ao escrever
    const DELETING_SPEED = 35;  // ms por caractere ao apagar
    const PAUSE_AFTER   = 2200; // ms de pausa após escrever a frase completa
    const PAUSE_BEFORE  = 300;  // ms de pausa antes de começar a próxima frase

    function tick() {
      const current = phrases[phraseIndex];

      if (isDeleting) {
        charIndex--;
        typewriterEl.firstChild.textContent = current.slice(0, charIndex);

        if (charIndex === 0) {
          isDeleting   = false;
          phraseIndex  = (phraseIndex + 1) % phrases.length;
          setTimeout(tick, PAUSE_BEFORE);
          return;
        }
        setTimeout(tick, DELETING_SPEED);

      } else {
        charIndex++;
        typewriterEl.firstChild.textContent = current.slice(0, charIndex);

        if (charIndex === current.length) {
          isDeleting = true;
          setTimeout(tick, PAUSE_AFTER);
          return;
        }
        setTimeout(tick, TYPING_SPEED);
      }
    }

    // Separa o texto atual em nó de texto + cursor
    typewriterEl.textContent = '';
    typewriterEl.appendChild(document.createTextNode(phrases[0]));
    typewriterEl.appendChild(cursor);

    // Inicia após um pequeno delay para a página carregar
    setTimeout(tick, 900);
  }


  /* ─────────────────────────────────────────────────────────────
     4. PARALLAX LEVE NO HERO BACKGROUND
     Move .hero-bg e .hero-grid-lines em velocidades diferentes
     conforme o scroll, criando profundidade sem peso visual.
     Usa requestAnimationFrame para performance máxima.
     Respeita prefers-reduced-motion para acessibilidade.
  ───────────────────────────────────────────────────────────── */
  const heroBg        = document.querySelector('.hero-bg');
  const heroGridLines = document.querySelector('.hero-grid-lines');
  const heroSection   = document.getElementById('hero');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (heroBg && heroGridLines && heroSection && !prefersReducedMotion) {
    let ticking = false;

    function applyParallax() {
      const scrollY      = window.scrollY;
      const heroHeight   = heroSection.offsetHeight;

      // Só aplica enquanto o hero está visível
      if (scrollY > heroHeight) {
        ticking = false;
        return;
      }

      // Velocidades diferentes = sensação de profundidade
      // bg se move mais devagar (fundo), grid um pouco mais rápido (frente)
      const bgOffset   = scrollY * 0.25;
      const gridOffset = scrollY * 0.15;

      heroBg.style.transform        = `translateY(${bgOffset}px)`;
      heroGridLines.style.transform = `translateY(${gridOffset}px)`;

      ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(applyParallax);
        ticking = true;
      }
    }, { passive: true });
  }
 
  /* ── Referências aos elementos ── */
  const inputConta   = document.getElementById('calc-conta');
  const inputSlider  = document.getElementById('calc-slider');
  const sliderValEl  = document.getElementById('calc-slider-val');
  const radioButtons = document.querySelectorAll('input[name="calc-tipo"]');
 
  const elMensal   = document.getElementById('calc-mensal');
  const elAnual    = document.getElementById('calc-anual');
  const elTotal    = document.getElementById('calc-total');
  const elPayback  = document.getElementById('calc-payback');
  const elResidual = document.getElementById('calc-residual');
  const elBarFill  = document.getElementById('calc-bar-fill');
  const elBarPct   = document.getElementById('calc-bar-pct');
  const elBarMax   = document.getElementById('calc-bar-max');
 
  if (!inputConta || !inputSlider) return; // seção não existe na página
 
  /* ── Constantes de cálculo ── */
  // Custo médio de instalação por R$ de conta mensal
  // Residencial: ~R$ 1.000 por R$ 100/mês de conta
  // Comercial:   ~R$ 900  por R$ 100/mês  (escala melhor)
  // Industrial:  ~R$ 800  por R$ 100/mês  (maior escala)
  const CUSTO_POR_100 = {
    residencial: 1000,
    comercial:   900,
    industrial:  800,
  };
 
  // Taxa de reajuste anual de energia (proteção contra inflação tarifária)
  const REAJUSTE_ANUAL = 0.12; // 12% ao ano (média histórica Brasil)
 
  // Conta residual mínima (disponibilidade / taxa de iluminação pública)
  const RESIDUAL_PCT = 0.13; // ~13% da conta original permanece
 
  /* ── Atualiza o gradiente do slider ── */
  function updateSliderGradient(val) {
    const min = +inputSlider.min;
    const max = +inputSlider.max;
    const pct = ((val - min) / (max - min)) * 100;
    inputSlider.style.setProperty('--slider-pct', pct + '%');
  }
 
  /* ── Formata número como moeda BRL ── */
  function brl(value) {
    return value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  }
 
  /* ── Anima a troca de valor nos outputs ── */
  function flashUpdate(el, newText) {
    el.style.opacity = '0.3';
    setTimeout(() => {
      el.textContent = newText;
      el.style.transition = 'opacity .25s';
      el.style.opacity = '1';
    }, 150);
  }
 
  /* ── Cálculo principal ── */
  function calcular() {
    const conta = Math.max(50, Math.min(100000, +inputConta.value || 0));
    const pct   = +inputSlider.value / 100;
    const tipo  = [...radioButtons].find(r => r.checked)?.value || 'residencial';
 
    // Economia mensal: conta × percentual de geração
    const economiaMensal = conta * pct;
 
    // Conta residual (taxa mínima que sempre fica)
    const contaResidual = conta * RESIDUAL_PCT;
 
    // Economia real = economia - o que já seria a conta residual de qualquer forma
    // (simplificado: usamos economiaMensal direto, pois o residual já está na conta)
    const economiaAnual = economiaMensal * 12;
 
    // Projeção 25 anos com reajuste tarifário acumulado
    // Cada ano a conta subiria X%, mas com solar você fica imune ao reajuste
    // Então calculamos quanto você teria pago SEM solar e subtrai o residual
    let totalEconomia = 0;
    let contaProjetada = conta;
    for (let ano = 1; ano <= 25; ano++) {
      totalEconomia += contaProjetada * pct * 12;
      contaProjetada *= (1 + REAJUSTE_ANUAL);
    }
 
    // Payback: custo estimado do sistema ÷ economia mensal
    const custoSistema = (conta / 100) * CUSTO_POR_100[tipo];
    const paybackMeses = Math.round(custoSistema / economiaMensal);
 
    // Atualiza o slider label
    sliderValEl.textContent = Math.round(pct * 100) + '%';
    inputSlider.setAttribute('aria-valuetext', Math.round(pct * 100) + '%');
 
    // Atualiza outputs com animação
    flashUpdate(elMensal,   brl(economiaMensal));
    flashUpdate(elAnual,    brl(economiaAnual));
    flashUpdate(elTotal,    brl(Math.round(totalEconomia)));
    flashUpdate(elResidual, brl(Math.round(contaResidual)));
    flashUpdate(elPayback,  `~${paybackMeses} meses`);
 
    // Barra de progresso
    const pctDisplay = Math.round(pct * 100);
    elBarFill.style.width = pctDisplay + '%';
    elBarPct.textContent  = pctDisplay + '% economia';
    elBarMax.textContent  = brl(conta);
 
    // Atualiza gradiente do slider
    updateSliderGradient(+inputSlider.value);
  }
 
  /* ── Validação suave do input de conta ── */
  inputConta.addEventListener('input', () => {
    let val = +inputConta.value;
    if (val < 0) inputConta.value = 50;
    if (val > 100000) inputConta.value = 100000;
    calcular();
  });
 
  inputConta.addEventListener('blur', () => {
    if (!inputConta.value || +inputConta.value < 50) {
      inputConta.value = 50;
      calcular();
    }
  });
 
  /* ── Listeners do slider ── */
  inputSlider.addEventListener('input', calcular);
 
  /* ── Listeners dos radio buttons ── */
  radioButtons.forEach(r => r.addEventListener('change', calcular));
 
  /* ── Inicializa com os valores padrão ── */
  updateSliderGradient(+inputSlider.value);
  calcular();

}); // fim DOMContentLoaded