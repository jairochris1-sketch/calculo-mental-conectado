/* ══════════════════════════════════════════════════════════
   CÁLCULO MENTAL — GAME ENGINE INFINITO COM ARENA LIMPA
   Suporte a Digitação Física e Teclado Numérico Virtual
   ══════════════════════════════════════════════════════════ */

'use strict';

const G = {
  operacao: GAME_CONFIG.operacao,
  modo:     GAME_CONFIG.modo,
  nivel:    GAME_CONFIG.nivel,
  tempoLimite: GAME_CONFIG.tempoLimite,

  totalCertas: 0,
  totalErradas: 0,
  xpGanho: 0,
  sequenciaAtual: 0,
  sequenciaMaxima: 0,
  questaoNumero: 0,
  tempos: [],
  questaoAtual: null,
  timerInterval: null,
  timerStartedAt: null,
  tempoGasto: 0,
  questaoQueErrou: '',
  nivelAtual: GAME_CONFIG.nivel,

  // Timer de sessão (tempo total de treino)
  sessaoMinutos: 10,       // padrão 10 min
  sessaoTimerInterval: null,
  sessaoSegundosRestantes: 0,

  aguardandoResposta: false,
  gameOver: false,
  pausado: false,
  tempoAcumulado: 0,
  lastTickSec: 0,
};

const EL = {
  stateReady:     document.getElementById('state-ready'),
  statePlaying:   document.getElementById('state-playing'),
  stateFeedback:  document.getElementById('state-feedback'),
  stateGameover:  document.getElementById('state-gameover'),

  btnStart:       document.getElementById('btn-start'),
  btnAnswer:      document.getElementById('btn-answer'),
  btnContinuar:   document.getElementById('btn-continuar'),
  btnVerExplicacao: document.getElementById('btn-ver-explicacao'),
  btnJogarNovamente: document.getElementById('btn-jogar-novamente'),

  answerInput:    document.getElementById('answer-input'),
  displayText:    document.getElementById('display-text'),
  displayCursor:  document.getElementById('display-cursor'),
  displayPlaceholder: document.getElementById('display-placeholder'),

  questionExpressao: document.getElementById('question-expressao'),
  badgeRevisao:   document.getElementById('badge-revisao'),
  hudContaNum:    document.getElementById('hud-conta-num'),
  arenaProgressFill: document.getElementById('arena-progress-fill'),
  arenaNivelBadge: document.getElementById('arena-nivel-badge'),
  questionCard:   document.getElementById('question-card'),

  btnNaoSei:      document.getElementById('btn-nao-sei'),
  learnPanel:     document.getElementById('learn-panel'),
  btnFecharLearn: document.getElementById('btn-fechar-learn'),
  btnEntendi:     document.getElementById('btn-entendi'),
  learnExpr:      document.getElementById('learn-expr'),
  learnP1Titulo:  document.getElementById('learn-p1-titulo'),
  learnP1Texto:   document.getElementById('learn-p1-texto'),
  learnP1Exemplo: document.getElementById('learn-p1-exemplo'),
  learnP2Titulo:  document.getElementById('learn-p2-titulo'),
  learnP2Texto:   document.getElementById('learn-p2-texto'),
  learnResultado: document.getElementById('learn-resultado'),

  btnArenaTheme:  document.getElementById('btn-arena-theme'),
  arenaThemeIcon: document.getElementById('arena-theme-icon'),
  btnPauseArena:  document.getElementById('btn-pause-arena'),
  pauseArenaIcon: document.getElementById('pause-arena-icon'),
  pauseArenaText: document.getElementById('pause-arena-text'),
  badgePaused:    document.getElementById('badge-paused'),
  gameoverIcon:   document.getElementById('gameover-icon'),
  gameoverTitle:  document.getElementById('gameover-title'),
  gameoverSub:    document.getElementById('gameover-sub'),

  feedbackCard:   document.getElementById('feedback-card'),
  feedbackIcon:   document.getElementById('feedback-icon'),
  feedbackTitle:  document.getElementById('feedback-title'),
  feedbackXp:     document.getElementById('feedback-xp'),
  explicacaoBox:  document.getElementById('explicacao-box'),
  explicacaoContent: document.getElementById('explicacao-content'),

  comboCount:     document.getElementById('combo-count'),
  timerBar:       document.getElementById('timer-bar'),
  xpCounter:      document.getElementById('xp-counter'),
  recordDisplay:  document.getElementById('record-display'),

  gameoverStats:  document.getElementById('gameover-stats'),
  gameoverErrou:  document.getElementById('gameover-errou'),
  sessionClock:   document.getElementById('session-clock'),
  sessionClockDivider: document.getElementById('session-clock-divider'),
  sessionClockTime: document.getElementById('session-clock-time'),
};

// ── Modo Claro / Escuro da Arena ────────────────────────────────────────
(function initArenaTheme() {
  const saved = localStorage.getItem('arena_theme');
  if (saved === 'dark') {
    document.body.classList.add('arena-theme-dark');
    if (EL.arenaThemeIcon) EL.arenaThemeIcon.textContent = '☀️';
  }
  EL.btnArenaTheme?.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('arena-theme-dark');
    localStorage.setItem('arena_theme', isDark ? 'dark' : 'light');
    if (EL.arenaThemeIcon) EL.arenaThemeIcon.textContent = isDark ? '☀️' : '🌙';
    if (window.soundSystem) window.soundSystem.playKeypress();
  });
})();

// ── Eventos ─────────────────────────────────────────────────────────────

// Seletor de tempo de treino
document.querySelectorAll('.session-time-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.session-time-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    G.sessaoMinutos = parseInt(btn.dataset.minutes, 10);
    // Limpa input custom ao clicar nos botões
    const customInput = document.getElementById('session-custom-input');
    if (customInput) customInput.value = '';
    if (window.soundSystem) window.soundSystem.playKeypress();
  });
});

// Input de tempo customizado
const customTimeInput = document.getElementById('session-custom-input');
if (customTimeInput) {
  customTimeInput.addEventListener('input', () => {
    const val = parseInt(customTimeInput.value, 10);
    if (val > 0) {
      // Desativa botões predefinidos
      document.querySelectorAll('.session-time-btn').forEach(b => b.classList.remove('active'));
      G.sessaoMinutos = Math.min(val, 180);
    }
  });
}

EL.btnStart.addEventListener('click', iniciarJogo);
EL.btnAnswer.addEventListener('click', submeterResposta);
EL.btnPauseArena?.addEventListener('click', togglePausaTreino);
EL.btnNaoSei?.addEventListener('click', acionarNaoSei);
EL.btnEntendi?.addEventListener('click', continuarAposAprender);
EL.btnFecharLearn?.addEventListener('click', continuarAposAprender);
EL.btnContinuar.addEventListener('click', () => {
  if (window.soundSystem) window.soundSystem.playKeypress();
  mostrarEstado('playing');
  carregarQuestao();
});
EL.btnJogarNovamente?.addEventListener('click', () => location.reload());
EL.btnVerExplicacao.addEventListener('click', verExplicacao);

// Sincronização do input invisível com o display visual limpo
EL.answerInput.addEventListener('input', () => {
  sincronizarDisplay();
  if (window.soundSystem) window.soundSystem.playKeypress();
});

EL.answerInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && G.aguardandoResposta) {
    submeterResposta();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !EL.stateFeedback.classList.contains('hidden')) {
    mostrarEstado('playing');
    carregarQuestao();
  }
});

// Teclado Numérico Virtual
document.querySelectorAll('.numpad-key[data-key]').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    if (!G.aguardandoResposta) return;
    const num = btn.dataset.key;
    EL.answerInput.value += num;
    sincronizarDisplay();
    if (window.soundSystem) window.soundSystem.playKeypress();
    EL.answerInput.focus();
  });
});

// Botão C (Clear) removido — substituído por vírgula no numpad

document.querySelector('.numpad-comma')?.addEventListener('click', (e) => {
  e.preventDefault();
  if (!G.aguardandoResposta) return;
  EL.answerInput.value += ',';
  sincronizarDisplay();
  if (window.soundSystem) window.soundSystem.playKeypress();
  EL.answerInput.focus();
});

document.getElementById('btn-numpad-del')?.addEventListener('click', (e) => {
  e.preventDefault();
  EL.answerInput.value = EL.answerInput.value.slice(0, -1);
  sincronizarDisplay();
  if (window.soundSystem) window.soundSystem.playKeypress();
  EL.answerInput.focus();
});

function sincronizarDisplay() {
  if (EL.displayText) {
    EL.displayText.textContent = EL.answerInput.value;
  }
  if (EL.displayPlaceholder) {
    EL.displayPlaceholder.classList.toggle('hidden', EL.answerInput.value.length > 0);
  }
}

// ── Inicialização ────────────────────────────────────────────────────────
function iniciarJogo() {
  document.body.classList.add('arena-playing-mode');
  if (window.soundSystem) window.soundSystem.playKeypress();
  EL.btnPauseArena?.classList.remove('hidden');
  mostrarEstado('playing');
  iniciarTimerSessao();
  carregarQuestao();
}

function togglePausaTreino() {
  if (G.gameOver) return;
  if (window.soundSystem) window.soundSystem.playKeypress();

  if (!G.pausado) {
    G.pausado = true;
    G.tempoAcumulado = G.tempoGasto;
    pararTimer();
    pararTimerSessao();
    EL.btnPauseArena?.classList.add('is-paused');
    if (EL.pauseArenaIcon) EL.pauseArenaIcon.textContent = '▶';
    if (EL.pauseArenaText) EL.pauseArenaText.textContent = 'Retomar';
    EL.badgePaused?.classList.remove('hidden');
  } else {
    retomarPosPausa();
  }
}

function retomarPosPausa() {
  if (!G.pausado) return;
  G.pausado = false;
  EL.btnPauseArena?.classList.remove('is-paused');
  if (EL.pauseArenaIcon) EL.pauseArenaIcon.textContent = '⏸';
  if (EL.pauseArenaText) EL.pauseArenaText.textContent = 'Pausar';
  EL.badgePaused?.classList.add('hidden');
  if (G.aguardandoResposta) {
    iniciarTimer(true);
    setTimeout(() => EL.answerInput.focus(), 50);
  }
  if (G.sessaoMinutos > 0 && G.sessaoSegundosRestantes > 0) {
    iniciarTimerSessao(true);
  }
}

async function carregarQuestao() {
  G.aguardandoResposta = false;
  G.pausado = false;
  G.tempoAcumulado = 0;
  EL.btnPauseArena?.classList.remove('is-paused');
  if (EL.pauseArenaIcon) EL.pauseArenaIcon.textContent = '⏸';
  if (EL.pauseArenaText) EL.pauseArenaText.textContent = 'Pausar';
  EL.badgePaused?.classList.add('hidden');
  G.questaoNumero++;
  EL.answerInput.value = '';
  sincronizarDisplay();
  EL.learnPanel?.classList.add('hidden');
  if (EL.btnNaoSei) EL.btnNaoSei.disabled = false;

  EL.questionCard.classList.remove('correct', 'wrong');
  if (EL.hudContaNum) {
    EL.hudContaNum.textContent = `CONTA #${G.questaoNumero}`;
  }
  if (EL.arenaNivelBadge) {
    EL.arenaNivelBadge.textContent = `Nível ${G.nivelAtual}`;
  }

  // Atualiza barra de progresso do treino
  if (EL.arenaProgressFill) {
    const pct = Math.min(100, (G.questaoNumero / 20) * 100);
    EL.arenaProgressFill.style.width = `${pct}%`;
  }

  try {
    const url = `${GAME_CONFIG.urlQuestao}?nivel=${G.nivelAtual}&conta=${G.questaoNumero}`;
    const resp = await fetch(url);
    const data = await resp.json();

    G.questaoAtual = data;
    const exprFormatada = data.expressao.includes('=')
      ? data.expressao
      : `${data.expressao} = ?`;
    EL.questionExpressao.textContent = exprFormatada;
    if (EL.badgeRevisao) {
      EL.badgeRevisao.classList.toggle('hidden', !data.revisao);
    }
    G.aguardandoResposta = true;

    iniciarTimer();
    setTimeout(() => EL.answerInput.focus(), 50);
  } catch (err) {
    console.error('Erro ao carregar cálculo:', err);
  }
}

async function acionarNaoSei() {
  if (!G.aguardandoResposta || G.gameOver) return;
  G.aguardandoResposta = false;
  pararTimer();
  if (EL.btnNaoSei) EL.btnNaoSei.disabled = true;
  if (window.soundSystem) window.soundSystem.playKeypress();

  try {
    const resp = await fetch(GAME_CONFIG.urlNaoSei, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': GAME_CONFIG.csrfToken,
      },
      body: JSON.stringify({}),
    });
    const data = await resp.json();
    if (!data.ok) return;

    // Pontuação pedagógica simbólica sem contar como acerto independente
    if (data.xp_aprendizado) {
      G.xpGanho += data.xp_aprendizado;
      atualizarStats();
      mostrarXpPopup(data.xp_aprendizado, 'Aprendido');
    }

    const expr = data.expressao || G.questaoAtual?.expressao || '';
    const exprFormatada = expr.includes('=') ? expr : `${expr} = ?`;
    const p = data.passos || {};

    if (EL.learnExpr) EL.learnExpr.textContent = exprFormatada;
    if (EL.learnP1Titulo) EL.learnP1Titulo.textContent = p.passo1_titulo || 'Entenda o cálculo';
    if (EL.learnP1Texto) EL.learnP1Texto.textContent = p.passo1_texto || 'Observe a decomposição abaixo:';
    if (EL.learnP1Exemplo) {
      EL.learnP1Exemplo.textContent = p.passo1_exemplo || `${expr} = ${data.resposta_correta}`;
      EL.learnP1Exemplo.classList.toggle('hidden', !EL.learnP1Exemplo.textContent);
    }
    if (EL.learnP2Titulo) EL.learnP2Titulo.textContent = p.passo2_titulo || 'Aprenda o padrão';
    if (EL.learnP2Texto) EL.learnP2Texto.textContent = p.passo2_texto || 'Pratique esse raciocínio para responder mais rápido na próxima!';
    if (EL.learnResultado) EL.learnResultado.textContent = data.resposta_correta;

    EL.learnPanel?.classList.remove('hidden');
  } catch (err) {
    console.error('Erro ao buscar explicação:', err);
  }
}

function continuarAposAprender() {
  if (window.soundSystem) window.soundSystem.playKeypress();
  EL.learnPanel?.classList.add('hidden');
  carregarQuestao();
}

async function submeterResposta() {
  if (!G.aguardandoResposta) return;
  if (G.pausado) retomarPosPausa();
  const resposta = EL.answerInput.value.trim();
  if (resposta === '') return;

  G.aguardandoResposta = false;
  pararTimer();

  const tempo = G.tempoGasto;
  G.tempos.push(tempo);

  try {
    const resp = await fetch(GAME_CONFIG.urlResponder, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': GAME_CONFIG.csrfToken,
      },
      body: JSON.stringify({
        resposta: resposta,
        tempo: tempo,
        modo: G.modo,
      }),
    });
    const data = await resp.json();
    processarResposta(data, resposta, tempo);
  } catch (err) {
    console.error('Erro ao responder:', err);
  }
}

function processarResposta(data, respostaUsuario, tempo) {
  if (data.correto) {
    const isUltraFast = tempo <= 1.8;
    if (window.soundSystem) {
      window.soundSystem.playCorrect(isUltraFast, G.sequenciaAtual);
    }

    G.totalCertas++;
    G.xpGanho += data.xp_ganho;
    G.sequenciaAtual++;
    if (G.sequenciaAtual > G.sequenciaMaxima) G.sequenciaMaxima = G.sequenciaAtual;

    if (G.sequenciaAtual > 0 && G.sequenciaAtual % 5 === 0) {
      if (window.soundSystem) window.soundSystem.playStreak(G.sequenciaAtual);
    }

    if (G.totalCertas % 8 === 0) G.nivelAtual = Math.min(100, G.nivelAtual + 1);

    EL.questionCard.classList.add('correct');
    atualizarStats();
    mostrarXpPopup(data.xp_ganho, data.velocidade_label);

    setTimeout(() => {
      EL.questionCard.classList.remove('correct');
      carregarQuestao();
    }, 280);

  } else {
    if (window.soundSystem) window.soundSystem.playWrong();

    G.totalErradas++;
    G.sequenciaAtual = 0;

    const expr = G.questaoAtual?.expressao || '';
    const correto = data.resposta_correta;
    G.questaoQueErrou = `${expr} = ${correto}`;

    EL.questionCard.classList.add('wrong');

    if (G.operacao === 'sobrevivencia' || G.modo === 'brutal') {
      setTimeout(() => finalizarJogo(data), 600);
      return;
    }

    mostrarFeedbackErro(data);
    atualizarStats();
  }
}

function mostrarFeedbackErro(data) {
  mostrarEstado('feedback');

  EL.feedbackCard.className = 'feedback-card wrong';
  EL.feedbackIcon.innerHTML = `
    <div class="feedback-brain-fail">
      <span class="brain-emoji">💡</span>
      <span class="brain-fail-badge">REVISE O RACIOCÍNIO</span>
    </div>
  `;
  EL.feedbackTitle.textContent = `A resposta correta era: ${data.resposta_correta}`;
  EL.feedbackXp.textContent = 'Veja o raciocínio mental abaixo para fixar na memória:';

  EL.explicacaoContent.innerHTML = data.explicacao || 'Pratique quebrando em números redondos!';
  EL.explicacaoBox.classList.add('show');
  EL.btnVerExplicacao.innerHTML = `<span>✕ Ocultar Raciocínio</span>`;
}

function verExplicacao() {
  if (window.soundSystem) window.soundSystem.playKeypress();
  const isShow = EL.explicacaoBox.classList.toggle('show');
  EL.btnVerExplicacao.innerHTML = isShow 
    ? `<span>✕ Ocultar Raciocínio</span>`
    : `<span>Ver Raciocínio Mental</span>`;
}

// ── Timer de Precisão ───────────────────────────────────────────────────
function iniciarTimer(retomando = false) {
  pararTimer();
  const offsetMs = retomando ? (G.tempoAcumulado * 1000) : 0;
  G.timerStartedAt = Date.now() - offsetMs;
  G.tempoGasto = retomando ? G.tempoAcumulado : 0;
  if (!retomando) G.lastTickSec = 0;

  if (G.tempoLimite === 0) return;

  if (EL.timerBar && !retomando) {
    EL.timerBar.style.width = '100%';
    EL.timerBar.classList.remove('danger');
  }

  G.timerInterval = setInterval(() => {
    const decorrido = (Date.now() - G.timerStartedAt) / 1000;
    G.tempoGasto = decorrido;
    const restante = Math.max(0, G.tempoLimite - decorrido);
    const pct = Math.max(0, (restante / G.tempoLimite) * 100);
    
    if (EL.timerBar) {
      EL.timerBar.style.width = pct + '%';
    }

    const secRestante = Math.ceil(restante);
    if (restante <= 3 && secRestante !== G.lastTickSec && secRestante > 0) {
      G.lastTickSec = secRestante;
      if (window.soundSystem) window.soundSystem.playTick();
    }

    if (pct < 28 && EL.timerBar) {
      EL.timerBar.classList.add('danger');
    }

    if (decorrido >= G.tempoLimite) {
      pararTimer();
      G.aguardandoResposta = false;
      G.tempoGasto = G.tempoLimite;

      if (window.soundSystem) window.soundSystem.playWrong();

      G.totalErradas++;
      G.sequenciaAtual = 0;
      const expr = G.questaoAtual?.expressao || '';
      G.questaoQueErrou = `${expr} (Tempo Esgotado)`;

      if (G.operacao === 'sobrevivencia' || G.modo === 'brutal') {
        finalizarJogo({ resposta_correta: '—', velocidade_label: '', xp_ganho: 0, correto: false, explicacao: '' });
      } else {
        mostrarFeedbackErro({
          correto: false,
          resposta_correta: G.questaoAtual?.resposta || '—',
          xp_ganho: 0,
          velocidade_label: '',
          explicacao: G.questaoAtual?.explicacao || 'O tempo acabou. Mantenha o foco!',
        });
        atualizarStats();
      }
    }
  }, 40);
}

function pararTimer() {
  if (G.timerInterval) {
    clearInterval(G.timerInterval);
    G.timerInterval = null;
  }
  if (!G.timerStartedAt) return;
  G.tempoGasto = (Date.now() - G.timerStartedAt) / 1000;
}

// ── Game Over / Resultados ───────────────────────────────────────────────
async function finalizarJogo(lastData) {
  pararTimer();
  pararTimerSessao();
  G.gameOver = true;

  if (window.soundSystem) window.soundSystem.playGameOver();

  const tempoMedio = G.tempos.length > 0
    ? G.tempos.reduce((a, b) => a + b, 0) / G.tempos.length
    : 0;
  const tempoMaisRapido = G.tempos.length > 0 ? Math.min(...G.tempos) : 0;

  try {
    const resp = await fetch(GAME_CONFIG.urlSalvarSessao, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': GAME_CONFIG.csrfToken,
      },
      body: JSON.stringify({
        operacao: G.operacao,
        modo: G.modo,
        total_certas: G.totalCertas,
        total_erradas: G.totalErradas,
        xp_ganho: G.xpGanho,
        sequencia_maxima: G.sequenciaMaxima,
        tempo_medio: tempoMedio,
        tempo_mais_rapido: tempoMaisRapido,
        questao_que_errou: G.questaoQueErrou,
        nivel_atual: G.nivelAtual,
      }),
    });
    const sessaoData = await resp.json();

    if (sessaoData.novo_recorde && window.soundSystem) {
      setTimeout(() => window.soundSystem.playRecord(), 400);
    }

    if (G.operacao === 'sobrevivencia' || G.modo === 'brutal') {
      mostrarGameover(sessaoData, lastData, tempoMedio, tempoMaisRapido);
    } else {
      if (sessaoData.sessao_id) {
        window.location.href = GAME_CONFIG.urlResultado + sessaoData.sessao_id + '/';
      } else {
        mostrarGameover(sessaoData, lastData, tempoMedio, tempoMaisRapido);
      }
    }
  } catch (err) {
    console.error('Erro ao salvar treino:', err);
    mostrarGameover({}, lastData, tempoMedio, tempoMaisRapido);
  }
}

function mostrarGameover(sessaoData, lastData, tempoMedio, tempoMaisRapido) {
  EL.btnPauseArena?.classList.add('hidden');
  mostrarEstado('gameover');
  const novoRecorde = sessaoData.novo_recorde;

  if (G.totalCertas === 0) {
    if (EL.gameoverIcon) EL.gameoverIcon.textContent = '⏱️';
    if (EL.gameoverTitle) {
      EL.gameoverTitle.textContent = (G.questaoQueErrou && G.questaoQueErrou.includes('Tempo Esgotado'))
        ? 'TEMPO ESGOTADO'
        : 'TREINO INTERROMPIDO';
    }
    if (EL.gameoverSub) {
      EL.gameoverSub.textContent = 'Você ainda não respondeu nenhuma conta. Tente novamente ou use "Não sei" para ver o passo a passo.';
    }
  } else if (G.questaoQueErrou) {
    if (EL.gameoverIcon) EL.gameoverIcon.textContent = '🎯';
    if (EL.gameoverTitle) EL.gameoverTitle.textContent = 'TREINO ENCERRADO';
    if (EL.gameoverSub) {
      EL.gameoverSub.textContent = `Você acertou ${G.totalCertas} conta(s)! Revise o último cálculo abaixo para evoluir.`;
    }
  } else {
    if (EL.gameoverIcon) EL.gameoverIcon.textContent = '🎯';
    if (EL.gameoverTitle) EL.gameoverTitle.textContent = 'TREINO CONCLUÍDO';
    if (EL.gameoverSub) {
      EL.gameoverSub.textContent = 'Excelente treino! Cada repetição fortalece seu raciocínio.';
    }
  }

  EL.gameoverStats.innerHTML = `
    <div class="go-stat">
      <div class="go-stat-val">+${G.xpGanho}</div>
      <div class="go-stat-label">XP Conquistado</div>
    </div>
    <div class="go-stat">
      <div class="go-stat-val ${novoRecorde ? 'hero-highlight' : ''}">${G.totalCertas}</div>
      <div class="go-stat-label">${novoRecorde ? '🏆 NOVO RECORDE!' : 'Contas Certas'}</div>
    </div>
    <div class="go-stat">
      <div class="go-stat-val">${tempoMedio.toFixed(1)}s</div>
      <div class="go-stat-label">Tempo Médio</div>
    </div>
    <div class="go-stat">
      <div class="go-stat-val">${tempoMaisRapido.toFixed(1)}s</div>
      <div class="go-stat-label">Cálculo Mais Rápido</div>
    </div>
  `;

  if (G.questaoQueErrou) {
    EL.gameoverErrou.innerHTML = `
      <span class="errou-label">Cálculo para revisar:</span>
      <span class="errou-questao">${G.questaoQueErrou}</span>
    `;
  }
}

function mostrarEstado(estado) {
  EL.stateReady.classList.add('hidden');
  EL.statePlaying.classList.add('hidden');
  EL.stateFeedback.classList.add('hidden');
  EL.stateGameover.classList.add('hidden');

  const map = {
    ready: EL.stateReady,
    playing: EL.statePlaying,
    feedback: EL.stateFeedback,
    gameover: EL.stateGameover,
  };
  map[estado]?.classList.remove('hidden');
}

function atualizarStats() {
  if (EL.xpCounter) EL.xpCounter.textContent = `${G.xpGanho}`;
  if (EL.comboCount) EL.comboCount.textContent = `x${G.sequenciaAtual}`;
}

function mostrarXpPopup(xp, label) {
  const popup = document.createElement('div');
  popup.className = 'celebration-popup';
  popup.innerHTML = `
    <div class="xp-celebration-inner">
      <div class="brain-halter-icon">
        <span class="halter-left">🏋️</span>
        <span class="brain-strong">🧠</span>
        <span class="halter-weight">💪</span>
      </div>
      <div class="xp-val-text">+${xp} XP</div>
    </div>
  `;

  const card = EL.questionCard || document.body;
  const rect = card.getBoundingClientRect();
  popup.style.left = `${rect.left + rect.width / 2 - 60}px`;
  popup.style.top = `${rect.top - 20}px`;

  document.body.appendChild(popup);
  setTimeout(() => popup.remove(), 1100);
}

mostrarEstado('ready');

// ── Timer de Sessão (Tempo Total de Treino) ─────────────────────────────
function iniciarTimerSessao(retomando = false) {
  pararTimerSessao();

  // Infinito (0 min) = sem countdown
  if (G.sessaoMinutos === 0) {
    if (EL.sessionClock) EL.sessionClock.classList.add('hidden');
    if (EL.sessionClockDivider) EL.sessionClockDivider.classList.add('hidden');
    return;
  }

  if (!retomando) {
    G.sessaoSegundosRestantes = G.sessaoMinutos * 60;
  }

  if (EL.sessionClock) EL.sessionClock.classList.remove('hidden');
  if (EL.sessionClockDivider) EL.sessionClockDivider.classList.remove('hidden');
  atualizarDisplaySessao();

  G.sessaoTimerInterval = setInterval(() => {
    if (G.gameOver) { pararTimerSessao(); return; }

    G.sessaoSegundosRestantes--;
    atualizarDisplaySessao();

    // Alerta visual nos últimos 30s
    if (G.sessaoSegundosRestantes <= 30 && EL.sessionClock) {
      EL.sessionClock.classList.add('session-ending');
    }

    // Alerta sonoro nos últimos 5s
    if (G.sessaoSegundosRestantes <= 5 && G.sessaoSegundosRestantes > 0) {
      if (window.soundSystem) window.soundSystem.playTick();
    }

    if (G.sessaoSegundosRestantes <= 0) {
      pararTimerSessao();
      G.aguardandoResposta = false;
      if (window.soundSystem) window.soundSystem.playGameOver();
      finalizarJogo({ resposta_correta: '—', velocidade_label: '', xp_ganho: 0, correto: false, explicacao: '' });
    }
  }, 1000);
}

function pararTimerSessao() {
  if (G.sessaoTimerInterval) {
    clearInterval(G.sessaoTimerInterval);
    G.sessaoTimerInterval = null;
  }
}

function atualizarDisplaySessao() {
  if (!EL.sessionClockTime) return;
  const min = Math.floor(G.sessaoSegundosRestantes / 60);
  const sec = G.sessaoSegundosRestantes % 60;
  EL.sessionClockTime.textContent = `${min}:${sec.toString().padStart(2, '0')}`;
}
