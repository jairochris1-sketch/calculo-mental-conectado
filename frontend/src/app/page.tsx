'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { BootstrapData } from '@/types/game';
import { Navbar } from '@/components/Navbar';
import { WelcomeModal } from '@/components/WelcomeModal';

const COR_BADGE: Record<string, string> = {
  azul: 'from-blue-600 to-blue-800',
  vermelho: 'from-rose-600 to-red-700',
  verde: 'from-emerald-600 to-teal-700',
  roxo: 'from-violet-600 to-indigo-700',
  dourado: 'from-amber-500 to-yellow-600',
};

const STATUS_STYLE: Record<string, { badge: string; bar: string }> = {
  strong: { badge: 'bg-emerald-100 text-emerald-800', bar: 'bg-emerald-500' },
  mid: { badge: 'bg-amber-100 text-amber-800', bar: 'bg-amber-500' },
  weak: { badge: 'bg-rose-100 text-rose-800', bar: 'bg-rose-500' },
  neutral: { badge: 'bg-slate-100 text-slate-600', bar: 'bg-slate-300' },
};

export default function HomePage() {
  const [data, setData] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [duracaoMin, setDuracaoMin] = useState<number>(0);
  const [duracaoCustom, setDuracaoCustom] = useState<string>('');

  const jogarHref = (slug: string, modo: string) =>
    duracaoMin > 0 ? `/jogar/${slug}/${modo}?duracao=${duracaoMin}` : `/jogar/${slug}/${modo}`;

  const load = useCallback(async () => {
    try {
      setErro('');
      const res = await api.getBootstrap();
      setData(res);
    } catch {
      setErro('Não foi possível conectar ao servidor Django. Verifique se o backend está rodando.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 ">
        <Navbar />
        <main className="mx-auto max-w-6xl px-4 py-12 text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-[#143ba4] border-t-transparent" />
          <p className="mt-3 text-sm font-semibold text-slate-600">Carregando seu painel...</p>
        </main>
      </div>
    );
  }

  if (erro || !data) {
    return (
      <div className="min-h-screen bg-slate-50 ">
        <Navbar />
        <main className="mx-auto max-w-xl px-4 py-12">
          <div className="rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
            <p className="text-base font-bold text-rose-700">{erro || 'Erro ao carregar dados.'}</p>
            <button
              onClick={load}
              className="mt-4 rounded-xl bg-[#143ba4] px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              Tentar novamente
            </button>
          </div>
        </main>
      </div>
    );
  }

  const { profile, operacoes, modos_tabuada, modos_multiplayer, dias_estudo, melhor_tempo, melhor_sequencia, sessoes_hoje, total_acertos, total_erros, diagnostico } = data;

  return (
    <div className="min-h-screen bg-slate-50 pb-12 ">
      <Navbar xpTotal={profile.xp_total} />

      {data.precisa_identificar && (
        <WelcomeModal avatares={data.avatares} onCompleted={load} />
      )}

      <main className="mx-auto max-w-6xl space-y-8 px-4 pt-6">
        {/* Hero Dashboard */}
        <section className="rounded-3xl bg-[#143ba4] p-6 sm:p-8 text-white shadow-xl">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              {profile.avatar ? (
                <img
                  src={profile.avatar.img}
                  alt={profile.avatar.nome}
                  className="h-16 w-16 rounded-2xl border-2 border-yellow-400 object-cover shadow-lg"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-yellow-400 bg-white/15 text-2xl font-black text-yellow-300 shadow-lg">
                  {profile.avatar_initial}
                </div>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    Olá, {profile.display_name}!
                  </h1>
                  {!profile.show_in_ranking && (
                    <span className="rounded-full bg-yellow-400/20 px-2.5 py-0.5 text-xs font-bold text-yellow-200">
                      🔒 Modo Estudo Privado
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-blue-100">
                  Nível <strong>{profile.nivel_nome}</strong> · {profile.xp_total} XP
                  {profile.cidade ? ` · 📍 ${profile.cidade}` : ''}
                </p>
              </div>
            </div>

            {/* 6 estatísticas no hero */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
              <div className="rounded-2xl bg-white/10 px-3 py-2.5 backdrop-blur-sm">
                <div className="text-lg font-extrabold text-yellow-300">{profile.xp_total}</div>
                <div className="text-[10px] font-semibold text-blue-100">XP Total</div>
              </div>
              <div className="rounded-2xl bg-white/10 px-3 py-2.5 backdrop-blur-sm">
                <div className="text-lg font-extrabold text-white">{diagnostico.total_partidas}</div>
                <div className="text-[10px] font-semibold text-blue-100">Partidas</div>
              </div>
              <div className="rounded-2xl bg-white/10 px-3 py-2.5 backdrop-blur-sm">
                <div className={`text-lg font-extrabold ${diagnostico.precisao_pct >= 80 ? 'text-emerald-300' : diagnostico.precisao_pct >= 60 ? 'text-amber-300' : 'text-rose-300'}`}>
                  {diagnostico.total_partidas > 0 ? `${diagnostico.precisao_pct}%` : '—'}
                </div>
                <div className="text-[10px] font-semibold text-blue-100">Precisão</div>
              </div>
              <div className="rounded-2xl bg-white/10 px-3 py-2.5 backdrop-blur-sm">
                <div className="text-lg font-extrabold text-white">{dias_estudo}</div>
                <div className="text-[10px] font-semibold text-blue-100">Dias de Estudo</div>
              </div>
              <div className="rounded-2xl bg-white/10 px-3 py-2.5 backdrop-blur-sm">
                <div className="text-lg font-extrabold text-emerald-300">{melhor_tempo}</div>
                <div className="text-[10px] font-semibold text-blue-100">Melhor Tempo</div>
              </div>
              <div className="rounded-2xl bg-white/10 px-3 py-2.5 backdrop-blur-sm">
                <div className="text-lg font-extrabold text-amber-300">{melhor_sequencia}</div>
                <div className="text-[10px] font-semibold text-blue-100">Melhor Sequência</div>
              </div>
            </div>
          </div>

          {/* Barra de XP */}
          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-blue-100">
              <span>Progresso para {profile.proximo_nivel}</span>
              <span className="text-yellow-300">
                {profile.xp_total} / {profile.meta_xp} XP ({profile.progresso_pct}%)
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-yellow-400 to-amber-300 transition-all duration-500"
                style={{ width: `${profile.progresso_pct}%` }}
              />
            </div>
          </div>

          {/* Faixa de acertos vs erros (só se tiver dados) */}
          {(total_acertos > 0 || total_erros > 0) && (
            <div className="mt-4 flex items-center gap-3">
              <span className="text-xs font-bold text-blue-200 w-24 shrink-0">Acertos globais</span>
              <div className="flex-1 h-2.5 rounded-full overflow-hidden bg-white/15 flex">
                <div
                  className="h-full bg-emerald-400 transition-all duration-500"
                  style={{ width: `${total_acertos + total_erros > 0 ? Math.round((total_acertos / (total_acertos + total_erros)) * 100) : 0}%` }}
                />
                <div className="h-full bg-rose-400 flex-1" />
              </div>
              <span className="text-xs font-bold text-emerald-300 w-20 text-right shrink-0">
                {total_acertos}✓ {total_erros}✗
              </span>
            </div>
          )}

          {/* Badge sessões hoje */}
          {sessoes_hoje > 0 && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/25 px-3 py-1 text-xs font-bold text-emerald-200">
              🔥 {sessoes_hoje} sessão{sessoes_hoje > 1 ? 'ões' : ''} hoje — Ótimo ritmo!
            </div>
          )}
        </section>

        {/* Diagnóstico da Base Matemática */}
        <section id="diagnostico-base" className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-slate-900">📊 Sua Base Matemática</h2>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#143ba4]">
                {diagnostico.total_partidas} partidas
              </span>
            </div>

            {/* 4 cards de estatísticas globais */}
            <div className="mb-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-50 p-3 text-center border border-slate-100">
                <div className={`text-xl font-black ${diagnostico.precisao_pct >= 80 ? 'text-emerald-600' : diagnostico.precisao_pct >= 60 ? 'text-amber-600' : 'text-rose-600'}`}>
                  {diagnostico.total_partidas > 0 ? `${diagnostico.precisao_pct}%` : '—'}
                </div>
                <div className="text-xs font-semibold text-slate-500">Precisão Global</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center border border-slate-100">
                <div className="text-xl font-black text-slate-900">{diagnostico.tempo_medio}</div>
                <div className="text-xs font-semibold text-slate-500">Tempo Médio</div>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3 text-center border border-emerald-100">
                <div className="text-xl font-black text-emerald-600">{diagnostico.dominadas_revisao}</div>
                <div className="text-xs font-semibold text-slate-500">✅ Dominadas</div>
              </div>
              <div className="rounded-xl bg-amber-50 p-3 text-center border border-amber-100">
                <div className="text-xl font-black text-amber-600">{diagnostico.pendentes_revisao}</div>
                <div className="text-xs font-semibold text-slate-500">⏳ Para Revisar</div>
              </div>
            </div>

            {/* Barras por operação com acertos/erros */}
            <div className="space-y-3">
              {diagnostico.desempenho_ops.map((op) => {
                const st = STATUS_STYLE[op.status_cls] || STATUS_STYLE.neutral;
                const total_tentativas = op.acertos + op.erros + op.nao_sei;
                return (
                  <div
                    key={op.slug}
                    className={`rounded-xl border p-3 ${op.status_cls === 'weak' ? 'border-rose-200 bg-rose-50/60' : 'border-slate-100 bg-slate-50/70'}`}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-bold text-sm text-slate-800">
                        <span>{op.icone}</span>
                        <span>{op.nome}</span>
                        {op.status_cls === 'weak' && (
                          <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">⚠ Prioridade</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-500">
                          {op.taxa !== null ? `${op.taxa}%` : '—'}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${st.badge}`}>
                          {op.status_label}
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full ${st.bar}`}
                        style={{ width: `${op.taxa ?? 0}%` }}
                      />
                    </div>
                    {total_tentativas > 0 && (
                      <div className="mt-1.5 flex gap-3 text-[11px] font-semibold text-slate-400">
                        <span className="text-emerald-600">✓ {op.acertos} acertos</span>
                        <span className="text-rose-500">✗ {op.erros} erros</span>
                        {op.nao_sei > 0 && <span className="text-amber-500">? {op.nao_sei} não sei</span>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-2 flex flex-col justify-between rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 to-white p-5 sm:p-6 shadow-sm">
            <div>
              <h2 className="mb-3 text-lg font-extrabold text-slate-900">
                💡 Dicas para Fortalecer sua Base
              </h2>
              {diagnostico.total_partidas === 0 ? (
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-center">
                  <p className="text-3xl mb-2">🚀</p>
                  <p className="text-sm font-bold text-[#143ba4]">Comece agora!</p>
                  <p className="text-xs text-slate-600 mt-1">Faça sua primeira partida para ver seu diagnóstico personalizado aqui.</p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {diagnostico.dicas.map((dica, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl border border-blue-100 bg-white p-3.5 text-sm leading-relaxed text-slate-700 shadow-xs"
                    >
                      <span className="mr-1.5">{idx === 0 ? '🎯' : idx === 1 ? '⏱️' : '📈'}</span>
                      {dica}
                    </li>
                  ))}
                </ul>
              )}

              {/* Resumo rápido acertos vs erros */}
              {diagnostico.total_partidas > 0 && (
                <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <div className="mb-2 text-xs font-bold text-slate-600">Resumo das respostas</div>
                  <div className="flex gap-3 text-sm font-bold">
                    <span className="text-emerald-600">✓ {diagnostico.total_acertos} corretas</span>
                    <span className="text-rose-500">✗ {diagnostico.total_erros} erradas</span>
                    <span className="text-amber-500">? {diagnostico.total_nao_sei} não sei</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 flex">
                    {(() => {
                      const tot = diagnostico.total_acertos + diagnostico.total_erros + diagnostico.total_nao_sei;
                      if (tot === 0) return null;
                      const pA = Math.round((diagnostico.total_acertos / tot) * 100);
                      const pE = Math.round((diagnostico.total_erros / tot) * 100);
                      return (
                        <>
                          <div className="h-full bg-emerald-500" style={{ width: `${pA}%` }} />
                          <div className="h-full bg-rose-400" style={{ width: `${pE}%` }} />
                          <div className="h-full bg-amber-400 flex-1" />
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>

            {diagnostico.cta_op && (
              <Link
                href={`/jogar/${diagnostico.cta_op[0]}/tranquilo`}
                className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#143ba4] to-[#0f2e85] px-4 py-3 text-sm font-extrabold text-white shadow hover:brightness-110 transition"
              >
                {diagnostico.cta_op[1]} →
              </Link>
            )}
          </div>
        </section>

                            {/* Operações Básicas + Maratona */}
                            <section>
                              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                  <h2 className="text-xl font-extrabold text-slate-900">🧮 Operações e Maratona</h2>
                                  <span className="text-xs font-semibold text-slate-500">Escolha o ritmo e o tempo do seu treino</span>
                                </div>

                                {/* Seletor de duração do treino */}
                                <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
                                  <span className="px-1.5 text-xs font-extrabold text-slate-600">⏱️ Tempo:</span>
                                  {[
                                    { label: 'Livre', min: 0 },
                                    { label: '1 min', min: 1 },
                                    { label: '3 min', min: 3 },
                                    { label: '5 min', min: 5 },
                                    { label: '10 min', min: 10 },
                                  ].map((opt) => {
                                    const active = duracaoMin === opt.min && duracaoCustom === '';
                                    return (
                                      <button
                                        key={opt.min}
                                        type="button"
                                        onClick={() => {
                                          setDuracaoMin(opt.min);
                                          setDuracaoCustom('');
                                        }}
                                        className={`rounded-xl px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                                          active
                                            ? 'bg-[#143ba4] text-white shadow-xs'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    );
                                  })}
                                  <div className="flex items-center gap-1 pl-1">
                                    <input
                                      type="number"
                                      min={1}
                                      max={180}
                                      value={duracaoCustom}
                                      onChange={(e) => {
                                        const raw = e.target.value.replace(/[^0-9]/g, '').slice(0, 3);
                                        setDuracaoCustom(raw);
                                        const parsed = parseInt(raw, 10);
                                        if (!isNaN(parsed) && parsed > 0) {
                                          setDuracaoMin(Math.min(180, parsed));
                                        } else if (raw === '') {
                                          setDuracaoMin(0);
                                        }
                                      }}
                                      placeholder="Outro"
                                      aria-label="Tempo personalizado em minutos"
                                      className={`w-16 rounded-xl border px-2 py-1 text-center text-xs font-bold outline-none transition ${
                                        duracaoCustom !== ''
                                          ? 'border-[#143ba4] bg-blue-50 text-[#143ba4]'
                                          : 'border-slate-200 bg-slate-50 text-slate-700 focus:border-[#143ba4]'
                                      }`}
                                    />
                                    <span className="text-[11px] font-semibold text-slate-500">min</span>
                                  </div>
                                </div>
                              </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {operacoes.map((op) => (
              <div
                key={op.slug}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${COR_BADGE[op.cor] || COR_BADGE.azul
                        } text-xl text-white shadow`}
                    >
                      {op.icone}
                    </span>
                    <div className="text-right">
                      {op.nivel !== null && (
                        <span className="block text-xs font-bold text-blue-700">Nível {op.nivel}</span>
                      )}
                      <span className="text-xs font-semibold text-slate-500">Recorde: {op.record}</span>
                    </div>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">{op.nome}</h3>
                  <p className="mt-1 text-sm text-slate-600">{op.descricao}</p>
                </div>

                                    <div className="mt-4 grid grid-cols-3 gap-2">
                                      <Link
                                        href={jogarHref(op.slug, 'tranquilo')}
                                        className="rounded-xl border border-slate-200 bg-slate-50 py-2 text-center text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                                      >
                                        Tranquilo
                                      </Link>
                                      <Link
                                        href={jogarHref(op.slug, 'velocidade')}
                                        className="rounded-xl bg-[#143ba4] py-2 text-center text-xs font-bold text-white hover:bg-[#0f2e85]"
                                      >
                                        Velocidade
                                      </Link>
                                      <Link
                                        href={jogarHref(op.slug, 'brutal')}
                                        className="rounded-xl border border-amber-300 bg-amber-50 py-2 text-center text-xs font-bold text-amber-800 hover:bg-amber-100"
                                      >
                                        Intensivo
                                      </Link>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </section>

                            {/* Tabuada + Multiplayer */}
                            <section className="grid gap-6 md:grid-cols-2">
                              <div>
                                <h2 className="mb-3 text-xl font-extrabold text-slate-900">📐 Mestre da Tabuada</h2>
                                <div className="space-y-3">
                                  {modos_tabuada.map((m) => (
                                    <Link
                                      key={m.slug}
                                      href={jogarHref(m.slug, 'tranquilo')}
                                      className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-300 hover:shadow-md"
                                    >
                                      <span
                                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${COR_BADGE[m.cor] || COR_BADGE.dourado
                                          } text-2xl text-white shadow`}
                                      >
                                        {m.icone}
                                      </span>
                                      <div className="flex-1">
                                        <h3 className="font-extrabold text-slate-900">{m.nome}</h3>
                                        <p className="text-xs text-slate-600 mt-0.5">{m.descricao}</p>
                                      </div>
                                      <span className="text-sm font-extrabold text-blue-700">Treinar →</span>
                                    </Link>
                                  ))}
                                </div>
                              </div>

          <div>
            <h2 className="mb-3 text-xl font-extrabold text-slate-900">⚔️ Multiplayer Local</h2>
            <div className="space-y-3">
              {modos_multiplayer.map((m) => (
                <Link
                  key={m.slug}
                  href={`/duelo/${m.slug}`}
                  className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-300 hover:shadow-md"
                >
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${COR_BADGE[m.cor] || COR_BADGE.azul
                      } text-2xl text-white shadow`}
                  >
                    {m.icone}
                  </span>
                  <div className="flex-1">
                    <h3 className="font-extrabold text-slate-900">{m.nome}</h3>
                    <p className="text-xs text-slate-600 mt-0.5">{m.descricao}</p>
                  </div>
                  <span className="text-sm font-extrabold text-blue-700">Jogar →</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
