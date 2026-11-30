/* ══════════════════════════════════════════════════════════
   DUELO MENTAL X1 E X3 — ENGINE MULTIPLAYER LOCAL
   P1 (Gatilho: Tecla A + Digitação)
   P2 (Gatilho: Tecla L + Digitação)
   P3 (Gatilho: Tecla 5 / NumLock + Digitação)
   ══════════════════════════════════════════════════════════ */

'use strict';

const M = {
  modo: MULTI_CONFIG.modo,
  questaoAtual: null,
  bloqueado: false,
  alvoPontos: 10,
  ativoPlayer: null, // quem bateu o sino/buzzer primeiro
  scores: { p1: 0, p2: 0, p3: 0 },
};

const D_EL = {
  expressao: document.getElementById('multi-expressao'),
  dica: document.getElementById('multi-dica'),
  calcCard: document.getElementById('multi-calc-card'),
  winnerModal: document.getElementById('winner-modal'),
  winnerTitle: document.getElementById('winner-title'),

  scoreP1: document.getElementById('score-p1'),
  scoreP2: document.getElementById('score-p2'),
  scoreP3: document.getElementById('score-p3'),

  inputP1: document.getElementById('input-p1'),
  inputP2: document.getElementById('input-p2'),
  inputP3: document.getElementById('input-p3'),

  laneP1: document.getElementById('lane-p1'),
  laneP2: document.getElementById('lane-p2'),
  laneP3: document.getElementById('lane-p3'),
};

// ── Início ───────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  carregarCalculoDuelo();
  setupKeyListeners();
});

async function carregarCalculoDuelo() {
  M.bloqueado = false;
  M.ativoPlayer = null;
  desativarInputs();
  removerDestaquesLanes();

  D_EL.calcCard.classList.remove('correct', 'wrong');
  D_EL.expressao.textContent = '…';

  try {
    const resp = await fetch(MULTI_CONFIG.urlQuestao);
    const data = await resp.json();
    M.questaoAtual = data;
    D_EL.expressao.textContent = data.expressao;
    D_EL.dica.textContent = data.dica || 'Aperte seu gatilho para responder!';
  } catch (e) {
    console.error('Erro duelo:', e);
  }
}

// ── Gatilhos e Teclado ───────────────────────────────────────────────────
function setupKeyListeners() {
  window.addEventListener('keydown', (e) => {
    if (M.bloqueado) return;

    const key = e.key.toLowerCase();

    // Se nenhum jogador bateu o sino ainda:
    if (!M.ativoPlayer) {
      if (key === 'a') {
        ativarVezJogador('p1');
        e.preventDefault();
      } else if (key === 'l') {
        ativarVezJogador('p2');
        e.preventDefault();
      } else if (key === '5' && M.modo === 'x3') {
        ativarVezJogador('p3');
        e.preventDefault();
      }
    } else {
      // Se já tem jogador ativo e ele aperta Enter:
      if (e.key === 'Enter') {
        verificarRespostaDuelo(M.ativoPlayer);
      }
    }
  });

  // Inputs individuais com Enter
  [D_EL.inputP1, D_EL.inputP2, D_EL.inputP3].forEach((input, idx) => {
    if (!input) return;
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const pKey = `p${idx + 1}`;
        verificarRespostaDuelo(pKey);
      }
    });
  });
}

function ativarVezJogador(player) {
  M.ativoPlayer = player;
  if (window.soundSystem) window.soundSystem.playKeypress();

  removerDestaquesLanes();
  desativarInputs();

  const lane = D_EL[`lane${player.toUpperCase()}`];
  const input = D_EL[`input${player.toUpperCase()}`];

  if (lane && input) {
    lane.classList.add('lane-active');
    input.disabled = false;
    input.value = '';
    input.focus();
    D_EL.dica.textContent = `Jogador ${player.slice(1)} está respondendo! (Pressione Enter)`;
  }
}

function verificarRespostaDuelo(player) {
  if (!M.questaoAtual || M.bloqueado) return;
  const input = D_EL[`input${player.toUpperCase()}`];
  if (!input) return;

  const valor = parseInt(input.value.trim(), 10);
  if (isNaN(valor)) return;

  M.bloqueado = true;

  if (valor === M.questaoAtual.resposta) {
    // Acertou: Ponto para o jogador
    if (window.soundSystem) window.soundSystem.playCorrect(true);
    M.scores[player]++;
    atualizarPlacar();

    D_EL.calcCard.classList.add('correct');
    D_EL.dica.textContent = `Ponto para o Jogador ${player.slice(1)}! 🔥`;

    if (M.scores[player] >= M.alvoPontos) {
      setTimeout(() => declararVencedor(player), 700);
      return;
    }

    setTimeout(carregarCalculoDuelo, 800);
  } else {
    // Errou: Perde 1 ponto e passa a vez
    if (window.soundSystem) window.soundSystem.playWrong();
    M.scores[player] = Math.max(0, M.scores[player] - 1);
    atualizarPlacar();

    D_EL.calcCard.classList.add('wrong');
    D_EL.dica.textContent = `Jogador ${player.slice(1)} errou! A resposta era ${M.questaoAtual.resposta}.`;

    setTimeout(carregarCalculoDuelo, 1200);
  }
}

function declararVencedor(player) {
  if (window.soundSystem) window.soundSystem.playRecord();
  D_EL.winnerTitle.textContent = `JOGADOR ${player.slice(1)} É O CAMPEÃO! 🏆`;
  D_EL.winnerModal.classList.remove('hidden');
}

function atualizarPlacar() {
  D_EL.scoreP1.textContent = M.scores.p1;
  D_EL.scoreP2.textContent = M.scores.p2;
  if (D_EL.scoreP3) D_EL.scoreP3.textContent = M.scores.p3;
}

function desativarInputs() {
  [D_EL.inputP1, D_EL.inputP2, D_EL.inputP3].forEach(inp => {
    if (inp) {
      inp.disabled = true;
      inp.value = '';
    }
  });
}

function removerDestaquesLanes() {
  [D_EL.laneP1, D_EL.laneP2, D_EL.laneP3].forEach(l => {
    if (l) l.classList.remove('lane-active');
  });
}

