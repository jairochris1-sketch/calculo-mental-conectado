'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { sound } from '@/lib/sound';
import { PassosAprendizado, QuestaoResponse } from '@/types/game';

const OP_NOMES: Record<string, string> = {
  soma: 'Soma',
  subtracao: 'Subtração',
  multiplicacao: 'Multiplicação',
  divisao: 'Divisão',
  sobrevivencia: 'Maratona de Cálculo',
  tabuada: 'Mestre da Tabuada',
  tabuada_inversa: 'Tabuada Inversa',
};

const MODO_NOMES: Record<string, string> = {
  tranquilo: 'Tranquilo',
  velocidade: 'Velocidade',
  brutal: 'Modo Intensivo',
};

export default function JogarPage() {
  const params = useParams<{ operacao: string; modo?: string[] }>();
  const searchParams = useSearchParams();
  const operacao = params?.operacao || 'soma';
  const rawModo = params?.modo?.[0] || 'velocidade';
  const modo = ['tranquilo', 'velocidade', 'brutal'].includes(rawModo) ? rawModo : 'velocidade';
  const tempoLimite = modo === 'tranquilo' ? 0 : modo === 'brutal' ? 8 : 15;
  const duracaoParam = Math.max(0, Math.min(180, parseInt(searchParams.get('duracao') || '0', 10) || 0));

  const [dark, setDark] = useState(false);
  const [sessaoTotalSeg, setSessaoTotalSeg] = useState(duracaoParam * 60);
  const [sessaoRestanteSeg, setSessaoRestanteSeg] = useState(duracaoParam * 60);
  const [customMinInput, setCustomMinInput] = useState(duracaoParam > 0 && ![1, 3, 5, 10].includes(duracaoParam) ? String(duracaoParam) : '');
  const [muted, setMuted] = useState(false);
  const [nivel, setNivel] = useState(1);
  const [questaoNum, setQuestaoNum] = useState(1);
  const [questao, setQuestao] = useState<QuestaoResponse | null>(null);
  const [resposta, setResposta] = useState('');
  const [pausado, setPausado] = useState(false);
  const [tempoRestante, setTempoRestante] = useState(tempoLimite);
  const [certas, setCertas] = useState(0);
  const [erradas, setErradas] = useState(0);
  const [sequencia, setSequencia] = useState(0);
  const [seqMax, setSeqMax] = useState(0);
  const [xpGanho, setXpGanho] = useState(0);
  const [feedback, setFeedback] = useState<{ tipo: 'ok' | 'err'; texto: string } | null>(null);
  const [hitPopup, setHitPopup] = useState<{ badge: string; xp: number; id: number } | null>(null);
  const [learnPanel, setLearnPanel] = useState<{
    expressao: string;
    resposta: number;
    dica?: string;
    passos?: PassosAprendizado;
  } | null>(null);
  const [gameOver, setGameOver] = useState<{
    errou: string;
    sessaoId?: number;
    novoRecorde?: boolean;
  } | null>(null);
  const [enviando, setEnviando] = useState(false);

  const temposRef = useRef<number[]>([]);
  const inicioQuestaoRef = useRef<number>(Date.now());
  const tempoAcumuladoRef = useRef<number>(0);
  const pausedAtRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const hitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('arena_theme') : null;
    if (saved === 'dark') setDark(true);
  }, []);

  function toggleTheme() {
    setDark((prev) => {
      const next = !prev;
      localStorage.setItem('arena_theme', next ? 'dark' : 'light');
      return next;
    });
  }

  const finalizarPartida = useCallback(
    async (questaoErroTexto: string, totalC: number, totalE: number, xp: number, sMax: number) => {
      const lista = temposRef.current;
      const tempoMedio = lista.length ? lista.reduce((a, b) => a + b, 0) / lista.length : 0;
      const tempoRapido = lista.length ? Math.min(...lista) : 0;
      try {
        const res = await api.salvarSessao({
          operacao,
          modo,
          total_certas: totalC,
          total_erradas: totalE,
          xp_ganho: xp,
          sequencia_maxima: sMax,
          tempo_medio: tempoMedio,
          tempo_mais_rapido: tempoRapido,
          questao_que_errou: questaoErroTexto,
          nivel_atual: nivel,
        });
        if (res.novo_recorde) sound.tocarRecorde();
        setGameOver({ errou: questaoErroTexto, sessaoId: res.sessao_id, novoRecorde: res.novo_recorde });
      } catch {
        setGameOver({ errou: questaoErroTexto });
      }
    },
    [operacao, modo, nivel]
  );

  const carregarQuestao = useCallback(
    async (num: number, niv: number) => {
      setFeedback(null);
      setLearnPanel(null);
      setResposta('');
      tempoAcumuladoRef.current = 0;
      pausedAtRef.current = null;
      setTempoRestante(tempoLimite);
      const q = await api.getQuestao(operacao, niv, num);
      setQuestao(q);
      inicioQuestaoRef.current = Date.now();
      setTimeout(() => inputRef.current?.focus(), 30);
    },
    [operacao, tempoLimite]
  );

  useEffect(() => {
    api.getBootstrap().then((b) => {
      const nivMap = b.profile.niveis as Record<string, number>;
      const nivInicial = nivMap[operacao] || 1;
      setNivel(nivInicial);
      carregarQuestao(1, nivInicial);
    });
  }, [operacao, carregarQuestao]);

  // Timer da conta
  useEffect(() => {
    if (tempoLimite <= 0 || pausado || gameOver || learnPanel || !questao) return;
    const id = setInterval(() => {
      const decorrido = (tempoAcumuladoRef.current + (Date.now() - inicioQuestaoRef.current)) / 1000;
      const rest = Math.max(0, tempoLimite - decorrido);
      setTempoRestante(rest);
      if (rest <= 0) {
        clearInterval(id);
        sound.tocarErro();
        finalizarPartida(`Tempo esgotado em ${questao.expressao}`, certas, erradas + 1, xpGanho, seqMax);
      }
    }, 100);
    return () => clearInterval(id);
  }, [tempoLimite, pausado, gameOver, learnPanel, questao, certas, erradas, xpGanho, seqMax, finalizarPartida]);

  // Timer total da sessão de treino (quando o usuário definiu uma duração)
  useEffect(() => {
    if (sessaoTotalSeg <= 0 || pausado || gameOver || learnPanel || !questao) return;
    const id = setInterval(() => {
      setSessaoRestanteSeg((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          sound.tocarRecorde();
          finalizarPartida('', certas, erradas, xpGanho, seqMax);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [sessaoTotalSeg, pausado, gameOver, learnPanel, questao, certas, erradas, xpGanho, seqMax, finalizarPartida]);

  function aplicarDuracaoSessao(minutos: number) {
    const clamped = Math.max(0, Math.min(180, minutos));
    setSessaoTotalSeg(clamped * 60);
    setSessaoRestanteSeg(clamped * 60);
  }

  function formatarMMSS(seg: number): string {
    const m = Math.floor(seg / 60);
    const s = seg % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function togglePausa() {
    if (gameOver || learnPanel) return;
    if (!pausado) {
      tempoAcumuladoRef.current += Date.now() - inicioQuestaoRef.current;
      pausedAtRef.current = Date.now();
      setPausado(true);
    } else {
      inicioQuestaoRef.current = Date.now();
      pausedAtRef.current = null;
      setPausado(false);
    }
  }

  const enviarResposta = useCallback(async () => {
    if (!questao || !resposta.trim() || enviando || pausado || learnPanel || gameOver) return;
    setEnviando(true);
    const tempoSeg = Number(((tempoAcumuladoRef.current + (Date.now() - inicioQuestaoRef.current)) / 1000).toFixed(2));
    try {
      const res = await api.responder({
        resposta: resposta.replace(',', '.'),
        tempo: tempoSeg,
        modo,
      });

      if (res.correto) {
        temposRef.current.push(tempoSeg);
        const novoC = certas + 1;
        const novaSeq = sequencia + 1;
        const novoSeqMax = Math.max(seqMax, novaSeq);
        const xpDaConta = res.xp_ganho || 10;
        const novoXp = xpGanho + xpDaConta;
        const proxNum = questaoNum + 1;
        const proxNiv = novoC % 5 === 0 ? Math.min(100, nivel + 1) : nivel;
        const rapido = tempoSeg <= 2.5;

        sound.tocarAcerto(novaSeq, rapido);

        const badge = rapido
          ? '⚡ MUITO RÁPIDO!'
          : novaSeq >= 5
            ? `🔥 SEQUÊNCIA ${novaSeq}x!`
            : novaSeq >= 3
              ? '✨ MANDOU BEM!'
              : '⚡ EXCELENTE!';

        setCertas(novoC);
        setSequencia(novaSeq);
        setSeqMax(novoSeqMax);
        setXpGanho(novoXp);
        setQuestaoNum(proxNum);
        setNivel(proxNiv);
        setFeedback(null);
        setHitPopup({ badge, xp: xpDaConta, id: Date.now() });

        if (hitTimerRef.current) clearTimeout(hitTimerRef.current);
        hitTimerRef.current = setTimeout(() => {
          setHitPopup(null);
        }, 950);

        setTimeout(() => {
          carregarQuestao(proxNum, proxNiv);
        }, 500);
      } else {
        sound.tocarErro();
        const novoE = erradas + 1;
        setErradas(novoE);
        setSequencia(0);
        if (modo === 'brutal' || operacao === 'sobrevivencia') {
          await finalizarPartida(
            `${questao.expressao} (correta: ${res.resposta_correta})`,
            certas,
            novoE,
            xpGanho,
            seqMax
          );
        } else {
          setFeedback({
            tipo: 'err',
            texto: `❌ Resposta correta: ${res.resposta_correta}`,
          });
          setTimeout(() => {
            const proxNum = questaoNum + 1;
            setQuestaoNum(proxNum);
            carregarQuestao(proxNum, nivel);
          }, 1200);
        }
      }
    } finally {
      setEnviando(false);
    }
  }, [
    questao,
    resposta,
    enviando,
    pausado,
    learnPanel,
    gameOver,
    operacao,
    certas,
    sequencia,
    seqMax,
    xpGanho,
    questaoNum,
    nivel,
    erradas,
    modo,
    carregarQuestao,
    finalizarPartida,
  ]);

  async function acionarNaoSei() {
    if (!questao || pausado || gameOver || learnPanel) return;
    const res = await api.naoSei();
    setXpGanho((x) => x + (res.xp_aprendizado || 2));
    setSequencia(0);
    setLearnPanel({
      expressao: res.expressao,
      resposta: res.resposta_correta,
      dica: res.explicacao,
      passos: res.passos,
    });
  }

  // Teclado físico quando o foco não está no input
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (gameOver || learnPanel || pausado) return;
      if (document.activeElement === inputRef.current) return;
      if (e.key >= '0' && e.key <= '9') {
        sound.tocarClick(e.key);
        setResposta((r) => (r.length < 10 ? r + e.key : r));
      } else if (e.key === '-' && resposta === '') {
        sound.tocarClick('-');
        setResposta('-');
      } else if (e.key === ',' || e.key === '.') {
        sound.tocarClick(e.key);
        setResposta((r) => (r.includes('.') || r.includes(',') ? r : r + ','));
      } else if (e.key === 'Backspace') {
        sound.tocarClick('Backspace');
        setResposta((r) => r.slice(0, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        enviarResposta();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enviarResposta, gameOver, learnPanel, pausado, resposta]);

  return (
    <div className={`min-h-screen transition-colors ${dark ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'}`}>
      {/* Topbar Pílula */}
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 pt-4">
        <Link
          href="/"
          className={`rounded-full px-4 py-2 text-xs font-extrabold text-white shadow transition ${dark ? 'bg-slate-800 hover:bg-slate-700 border border-slate-700' : 'bg-[#143ba4] hover:bg-[#0f2e85]'
            }`}
        >
          ← Sair
        </Link>

        <div
          className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold text-white shadow ${dark ? 'bg-slate-800 border border-slate-700' : 'bg-[#143ba4]'
            }`}
        >
          <span>{OP_NOMES[operacao] || operacao}</span>
          <span className="text-yellow-300">· {MODO_NOMES[modo]}</span>
          <span className={`hidden sm:inline ${dark ? 'text-slate-300' : 'text-blue-100'}`}>· Nível {nivel}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={togglePausa}
            className={`rounded-full px-3 py-2 text-xs font-bold text-white shadow cursor-pointer transition ${dark ? 'bg-slate-800 hover:bg-slate-700 border border-slate-700' : 'bg-[#143ba4] hover:bg-[#0f2e85]'
              }`}
          >
            {pausado ? '▶ Retomar' : '⏸ Pausar'}
          </button>
          <button
            onClick={() => setMuted(sound.toggleMute())}
            className={`rounded-full px-3 py-2 text-xs font-bold text-white shadow cursor-pointer transition ${dark ? 'bg-slate-800 hover:bg-slate-700 border border-slate-700' : 'bg-[#143ba4] hover:bg-[#0f2e85]'
              }`}
            title="Som"
          >
            {muted ? '🔇' : '🔊'}
          </button>
          <button
            onClick={toggleTheme}
            className={`rounded-full px-3 py-2 text-xs font-bold text-white shadow cursor-pointer transition ${dark ? 'bg-slate-800 hover:bg-slate-700 border border-slate-700' : 'bg-[#143ba4] hover:bg-[#0f2e85]'
              }`}
            title="Alternar tema"
          >
            {dark ? '☀️' : '🌙'}
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-6 px-4 py-6 lg:grid-cols-12">
        {/* Calculadora / Arena */}
        <section
          className={`lg:col-span-7 rounded-3xl border p-5 sm:p-7 shadow-xl ${dark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
            }`}
        >
          {/* Status bar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-emerald-500">
                ✅ {certas}
              </span>
              <span className="rounded-full bg-blue-500/15 px-3 py-1 text-blue-500">
                ⚡ +{xpGanho} XP
              </span>
              <span className="rounded-full bg-amber-500/15 px-3 py-1 text-amber-500">
                📈 Seq: {sequencia}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {questao?.revisao && (
                <span className="rounded-full bg-violet-600 px-2.5 py-1 text-[11px] font-extrabold text-white">
                  🔁 Revisão
                </span>
              )}
              {pausado && (
                <span className="rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold text-slate-950">
                  ⏸ Pausado
                </span>
              )}
              {sessaoTotalSeg > 0 && (
                <span
                  className={`rounded-full px-3 py-1 font-black ${
                    sessaoRestanteSeg <= 30
                      ? 'bg-amber-500 text-slate-950'
                      : dark
                      ? 'bg-slate-800 text-blue-300 border border-slate-700'
                      : 'bg-blue-50 text-[#143ba4] border border-blue-200'
                  }`}
                  title="Tempo restante da sessão"
                >
                  ⏳ {formatarMMSS(sessaoRestanteSeg)}
                </span>
              )}
              {tempoLimite > 0 && (
                <span
                  className={`rounded-full px-3 py-1 font-black ${tempoRestante <= 3 ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-900'
                    }`}
                >
                  ⏱️ {tempoRestante.toFixed(1)}s
                </span>
              )}
            </div>
          </div>

          {/* Barra de XP + Nível + Barra de Tempo */}
          <div className="mb-4 space-y-2.5">
            <div className="flex items-center gap-3">
              <span className={`flex items-center gap-1 text-xs font-extrabold shrink-0 ${dark ? 'text-slate-200' : 'text-slate-700'}`}>
                🏆 XP
              </span>
              <div className={`h-3 flex-1 overflow-hidden rounded-full ${dark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-green-500 transition-all duration-300"
                  style={{ width: `${Math.max(6, (certas % 5) * 20)}%` }}
                />
              </div>
              <span
                className={`rounded-full border px-3 py-0.5 text-xs font-extrabold shrink-0 ${dark ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-200 bg-slate-100 text-slate-800'
                  }`}
              >
                Nível {nivel}
              </span>
            </div>

            {tempoLimite > 0 && !gameOver && (
              <div className={`h-1.5 w-full overflow-hidden rounded-full ${dark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                <div
                  className={`h-full rounded-full transition-all duration-100 ${tempoRestante <= 3
                      ? 'bg-rose-500'
                      : tempoRestante <= 5
                        ? 'bg-amber-400'
                        : 'bg-[#143ba4]'
                    }`}
                  style={{ width: `${Math.max(0, Math.min(100, (tempoRestante / tempoLimite) * 100))}%` }}
                />
              </div>
            )}
          </div>

          {gameOver ? (
            <div className="py-6 text-center space-y-4">
              <div className="text-5xl">{certas === 0 ? '📘' : gameOver.novoRecorde ? '🏆' : '🎯'}</div>
              <h2 className="text-2xl font-black">
                {certas === 0
                  ? 'Treino Encerrado!'
                  : gameOver.novoRecorde
                    ? 'Novo Recorde!'
                    : 'Ótimo Treino!'}
              </h2>
              <p className={`text-sm ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                {certas === 0
                  ? 'Continue praticando no modo Tranquilo para ganhar confiança!'
                  : `Você acertou ${certas} conta(s) e ganhou +${xpGanho} XP.`}
              </p>
              {gameOver.errou && (
                <div
                  className={`rounded-xl border p-3 text-xs font-bold ${dark
                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                      : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                >
                  {gameOver.errou}
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                {gameOver.sessaoId && (
                  <Link
                    href={`/resultado/${gameOver.sessaoId}`}
                    className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-extrabold text-white"
                  >
                    Ver Resumo Completo
                  </Link>
                )}
                <button
                  onClick={() => window.location.reload()}
                  className="rounded-xl bg-yellow-400 px-5 py-2.5 text-sm font-extrabold text-[#0b246b] cursor-pointer"
                >
                  Jogar Novamente 🔄
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Visor da Expressão */}
              <div
                onClick={() => inputRef.current?.focus()}
                className={`relative mb-4 rounded-2xl p-6 text-center cursor-text overflow-visible ${dark ? 'bg-slate-800/80 border border-slate-700' : 'bg-slate-50 border border-slate-200'
                  }`}
              >
                {hitPopup && (
                  <div
                    key={hitPopup.id}
                    className="pointer-events-none absolute -top-5 right-3 sm:right-6 z-20 flex flex-col items-center animate-hit-pop select-none"
                  >
                    <div className="rounded-2xl border-[3px] border-white bg-gradient-to-b from-[#ffe259] to-[#ffbe2e] px-4 py-1.5 text-xs sm:text-sm font-black uppercase tracking-wide text-slate-900 shadow-[0_5px_0_rgba(0,0,0,0.22)]">
                      {hitPopup.badge}
                    </div>
                    <div className="mt-0.5 text-2xl sm:text-3xl font-black italic tracking-tight text-[#ffd43b] [text-shadow:0_3px_0_#78350f,0_5px_10px_rgba(0,0,0,0.35)]">
                      +{hitPopup.xp} XP
                    </div>
                  </div>
                )}
                <div className="text-3xl sm:text-4xl font-black tracking-wide">
                  {pausado ? '⏸ Treino Pausado' : questao?.expressao || '...'}
                </div>
                <div className="mt-3 flex justify-center">
                  <input
                    ref={inputRef}
                    type="text"
                    inputMode="decimal"
                    autoFocus
                    disabled={pausado || !!learnPanel}
                    value={resposta}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9,.\-]/g, '').slice(0, 10);
                      if (val !== resposta) {
                        sound.tocarClick(val.length < resposta.length ? 'Backspace' : val.slice(-1));
                      }
                      setResposta(val);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        enviarResposta();
                      }
                    }}
                    placeholder="?"
                    aria-label="Digite o resultado"
                    className={`w-48 rounded-xl border-2 px-4 py-2 text-center text-2xl sm:text-3xl font-black outline-none transition ${dark
                        ? 'border-slate-600 bg-slate-950 text-yellow-300 placeholder:text-slate-600 focus:border-yellow-400'
                        : 'border-blue-200 bg-white text-[#143ba4] placeholder:text-slate-300 focus:border-[#143ba4]'
                      }`}
                  />
                </div>
                {feedback && (
                  <div
                    className={`mt-2 text-sm font-extrabold ${feedback.tipo === 'ok' ? 'text-emerald-500' : 'text-rose-500'
                      }`}
                  >
                    {feedback.texto}
                  </div>
                )}
              </div>

              {/* Teclado Numérico */}
              <div className="grid grid-cols-3 gap-2.5">
                {['7', '8', '9', '4', '5', '6', '1', '2', '3'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    disabled={pausado}
                    onClick={() => {
                      sound.tocarClick(d);
                      setResposta((r) => (r.length < 10 ? r + d : r));
                    }}
                    className={`rounded-2xl py-3.5 text-xl font-black shadow-xs transition active:scale-95 cursor-pointer ${dark
                        ? 'bg-slate-800 text-white hover:bg-slate-700'
                        : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
                      }`}
                  >
                    {d}
                  </button>
                ))}
              </div>

              {/* Linha inferior 4 colunas: , 0 . ⌫ */}
              <div className="mt-2.5 grid grid-cols-4 gap-2.5">
                {[
                  { label: ',', action: () => setResposta((r) => (r.includes(',') || r.includes('.') ? r : r + ',')) },
                  { label: '0', action: () => setResposta((r) => (r.length < 10 ? r + '0' : r)) },
                  { label: '.', action: () => setResposta((r) => (r.includes(',') || r.includes('.') ? r : r + '.')) },
                  { label: '⌫', action: () => setResposta((r) => r.slice(0, -1)) },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    disabled={pausado}
                    onClick={() => {
                      sound.tocarClick(btn.label);
                      btn.action();
                    }}
                    className={`rounded-2xl py-3.5 text-xl font-black shadow-xs transition active:scale-95 cursor-pointer ${dark
                        ? 'bg-slate-800 text-white hover:bg-slate-700'
                        : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
                      }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              {/* Ações */}
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  disabled={pausado || !!learnPanel}
                  onClick={acionarNaoSei}
                  className="rounded-2xl border border-amber-400/60 bg-amber-400/15 py-3 text-sm font-extrabold text-amber-600 hover:bg-amber-400/25 cursor-pointer"
                >
                  ❓ Não sei
                </button>
                <button
                  type="button"
                  disabled={pausado || !resposta || enviando}
                  onClick={enviarResposta}
                  className="col-span-2 rounded-2xl bg-gradient-to-r from-[#143ba4] to-[#0f2e85] py-3 text-base font-black text-white shadow hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  Confirmar ✓
                </button>
              </div>
            </>
          )}
        </section>

        {/* Painel Lateral Aprenda com o Exemplo */}
        <aside className="lg:col-span-5">
          {learnPanel ? (
            <div
              className={`rounded-3xl border p-5 sm:p-6 shadow-xl space-y-4 ${dark ? 'border-amber-400/40 bg-slate-900' : 'border-blue-200 bg-white'
                }`}
            >
              <div className="flex items-center justify-between">
                <h3 className={`text-lg font-black ${dark ? 'text-blue-400' : 'text-[#143ba4]'}`}>💡 Aprenda com o exemplo!</h3>
                <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-black text-emerald-500">
                  +2 XP
                </span>
              </div>

              <div className={`rounded-xl p-3 text-center text-lg font-black ${dark ? 'bg-slate-950' : 'bg-slate-50'}`}>
                {learnPanel.expressao} = <span className="text-emerald-500">{learnPanel.resposta}</span>
              </div>

              {learnPanel.passos ? (
                <div className="space-y-3 text-sm">
                  <div className={`rounded-xl p-3 ${dark ? 'bg-white/5' : 'bg-blue-50'}`}>
                    <div className="font-extrabold text-blue-600">1. {learnPanel.passos.passo1_titulo}</div>
                    <p className="mt-1 opacity-90">{learnPanel.passos.passo1_texto}</p>
                    {learnPanel.passos.passo1_exemplo && (
                      <div className="mt-1 font-mono text-xs font-bold">{learnPanel.passos.passo1_exemplo}</div>
                    )}
                  </div>
                  <div className={`rounded-xl p-3 ${dark ? 'bg-white/5' : 'bg-emerald-50'}`}>
                    <div className="font-extrabold text-emerald-600">2. {learnPanel.passos.passo2_titulo}</div>
                    <p className="mt-1 opacity-90">{learnPanel.passos.passo2_texto}</p>
                  </div>
                </div>
              ) : (
                learnPanel.dica && <p className="text-sm">{learnPanel.dica}</p>
              )}

              <button
                type="button"
                onClick={() => {
                  const prox = questaoNum + 1;
                  setQuestaoNum(prox);
                  carregarQuestao(prox, nivel);
                }}
                className="w-full rounded-xl bg-blue-700 py-3 text-sm font-extrabold text-white hover:bg-blue-800 cursor-pointer"
              >
                Entendi, próxima conta! →
              </button>
            </div>
          ) : (
            <div
              className={`rounded-3xl border p-5 sm:p-6 shadow-sm space-y-4 ${dark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
                }`}
            >
              <div>
                <h3 className="text-base font-extrabold">⏱️ Duração do Treino</h3>
                <p className={`mt-1 text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Defina quanto tempo quer treinar ou use um tempo personalizado.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {[
                    { label: 'Livre', min: 0 },
                    { label: '1m', min: 1 },
                    { label: '3m', min: 3 },
                    { label: '5m', min: 5 },
                    { label: '10m', min: 10 },
                  ].map((opt) => {
                    const active = sessaoTotalSeg === opt.min * 60 && customMinInput === '';
                    return (
                      <button
                        key={opt.min}
                        type="button"
                        onClick={() => {
                          setCustomMinInput('');
                          aplicarDuracaoSessao(opt.min);
                        }}
                        className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                          active
                            ? 'bg-[#143ba4] text-white shadow-xs'
                            : dark
                            ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const parsed = parseInt(customMinInput, 10);
                    if (!isNaN(parsed) && parsed > 0) {
                      aplicarDuracaoSessao(parsed);
                    }
                  }}
                  className="mt-2.5 flex items-center gap-2"
                >
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={customMinInput}
                    onChange={(e) => setCustomMinInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
                    placeholder="Minutos personalizados"
                    aria-label="Minutos personalizados"
                    className={`w-full rounded-xl border px-3 py-1.5 text-xs font-bold outline-none transition ${
                      dark
                        ? 'border-slate-700 bg-slate-950 text-white placeholder:text-slate-500 focus:border-yellow-400'
                        : 'border-slate-200 bg-slate-50 text-slate-800 focus:border-[#143ba4]'
                    }`}
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-xl bg-[#143ba4] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#0f2e85] cursor-pointer"
                  >
                    Aplicar
                  </button>
                </form>
              </div>

              <div className={`border-t pt-3 ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
                <h3 className="text-base font-extrabold">🧠 Dica de Treino</h3>
                <p className={`mt-1 text-sm leading-relaxed ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                  Travou em alguma conta? Clique em <strong>&ldquo;Não sei&rdquo;</strong> para ver a resolução passo a passo. O sistema salva a questão e traz ela de volta depois como <strong>🔁 Revisão</strong> até você dominar!
                </p>
              </div>
              <button
                type="button"
                onClick={() => finalizarPartida('', certas, erradas, xpGanho, seqMax)}
                className="w-full rounded-xl border border-slate-300/60 py-2.5 text-xs font-bold hover:bg-slate-500/10 cursor-pointer"
              >
                Encerrar treino e salvar XP
              </button>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}
