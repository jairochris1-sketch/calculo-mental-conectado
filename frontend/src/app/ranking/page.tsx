'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { RankingData } from '@/types/game';
import { Navbar } from '@/components/Navbar';

const OPS = [
  { slug: 'sobrevivencia', label: '🎯 Maratona' },
  { slug: 'soma', label: '➕ Soma' },
  { slug: 'subtracao', label: '➖ Subtração' },
  { slug: 'multiplicacao', label: '✖️ Multiplicação' },
  { slug: 'divisao', label: '➗ Divisão' },
  { slug: 'tabuada', label: '📐 Tabuada' },
];

const MODOS = [
  { slug: 'tranquilo', label: 'Tranquilo' },
  { slug: 'velocidade', label: 'Velocidade' },
  { slug: 'brutal', label: 'Modo Intensivo' },
];

export default function RankingPage() {
  const [op, setOp] = useState('sobrevivencia');
  const [modo, setModo] = useState('velocidade');
  const [data, setData] = useState<RankingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await api.getRanking(op, modo);
        setData(res);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [op, modo]
  );

  useEffect(() => {
    load(false);
  }, [load]);

  const top3 = data?.entradas.slice(0, 3) || [];
  const p1 = top3[0];
  const p2 = top3[1];
  const p3 = top3[2];

  return (
    <div className="min-h-screen bg-[#143ba4] text-white pb-14 ">
      <Navbar xpTotal={data?.user_xp_atual} />

      <main className="mx-auto max-w-4xl px-4 pt-6 space-y-6">
        <div className="text-center space-y-3">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight uppercase">
            Ranking da Semana
          </h1>

          {data && (
            <div className="inline-block rounded-full border border-blue-400/30 bg-blue-900/50 px-5 py-2 text-xs sm:text-sm font-bold text-blue-100 shadow">
              {data.motivacao}
            </div>
          )}

          <div>
            <button
              onClick={() => load(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-full border border-yellow-400/50 bg-yellow-400/10 px-4 py-1.5 text-xs font-extrabold text-yellow-300 hover:bg-yellow-400/20 transition cursor-pointer"
            >
              <span className={refreshing ? 'animate-spin inline-block' : ''}>🔄</span>
              {refreshing ? 'Atualizando...' : 'Atualizar Rank'}
            </button>
          </div>
        </div>

        {/* Filtros */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
          <div className="flex flex-wrap justify-center gap-2">
            {OPS.map((item) => (
              <button
                key={item.slug}
                onClick={() => setOp(item.slug)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${op === item.slug
                    ? 'bg-yellow-400 text-[#0b246b] shadow'
                    : 'bg-white/10 text-blue-100 hover:bg-white/20'
                  }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {MODOS.map((item) => (
              <button
                key={item.slug}
                onClick={() => setModo(item.slug)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${modo === item.slug
                    ? 'bg-blue-500 text-white shadow'
                    : 'bg-white/10 text-blue-200 hover:bg-white/20'
                  }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {data && !data.show_in_ranking && (
          <div className="rounded-2xl border border-yellow-400/40 bg-yellow-400/10 p-4 text-center text-sm font-semibold text-yellow-200">
            🔒 Seu perfil está no <strong>Modo Estudo Privado</strong>. Você não aparece na lista pública, mas pode acompanhar o ranking normalmente.
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-blue-200 font-semibold">Carregando ranking...</div>
        ) : (
          <>
            {/* Pódio Top 3 */}
            {top3.length > 0 && (
              <div className="grid grid-cols-3 items-end gap-3 pt-2">
                {/* 2º Lugar */}
                <div className="rounded-2xl border border-blue-400/30 bg-[#0d2259] p-3 sm:p-4 text-center shadow-lg">
                  <div className="text-xs font-extrabold text-blue-300 mb-2">#2</div>
                  {p2 && (
                    <>
                      <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full border-2 border-slate-300 bg-blue-900 overflow-hidden">
                        {p2.avatar ? (
                          <img src={p2.avatar.img} alt={p2.avatar.nome} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-xl font-black">{p2.nome.slice(0, 1).toUpperCase()}</span>
                        )}
                      </div>
                      <div className="truncate text-sm font-extrabold">{p2.nome}</div>
                      <div className="mt-1 text-base font-black text-yellow-300">{p2.pontuacao} pts</div>
                      <div className="text-[11px] font-bold text-amber-200">⭐ {p2.xp_total} XP</div>
                      {p2.data_inicio && (
                        <div className="mt-0.5 text-[10px] text-blue-200">Desde {p2.data_inicio}</div>
                      )}
                    </>
                  )}
                </div>

                {/* 1º Lugar */}
                <div className="rounded-2xl border-2 border-yellow-400 bg-gradient-to-b from-[#17357e] to-[#0b1f54] p-4 sm:p-5 text-center shadow-2xl">
                  <div className="text-xl">👑</div>
                  <div className="text-xs font-black text-yellow-300 mb-2">#1</div>
                  {p1 && (
                    <>
                      <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full border-2 border-yellow-400 bg-blue-900 overflow-hidden shadow-lg">
                        {p1.avatar ? (
                          <img src={p1.avatar.img} alt={p1.avatar.nome} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-2xl font-black">{p1.nome.slice(0, 1).toUpperCase()}</span>
                        )}
                      </div>
                      <div className="truncate text-base font-black">{p1.nome}</div>
                      <div className="mt-1 text-lg font-black text-yellow-300">{p1.pontuacao} pts</div>
                      <div className="text-xs font-bold text-amber-200">⭐ {p1.xp_total} XP</div>
                      {p1.data_inicio && (
                        <div className="mt-0.5 text-[10px] text-blue-200">Desde {p1.data_inicio}</div>
                      )}
                    </>
                  )}
                </div>

                {/* 3º Lugar */}
                <div className="rounded-2xl border border-amber-500/30 bg-[#0d2259] p-3 sm:p-4 text-center shadow-lg">
                  <div className="text-xs font-extrabold text-amber-300 mb-2">#3</div>
                  {p3 && (
                    <>
                      <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full border-2 border-amber-500 bg-blue-900 overflow-hidden">
                        {p3.avatar ? (
                          <img src={p3.avatar.img} alt={p3.avatar.nome} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-xl font-black">{p3.nome.slice(0, 1).toUpperCase()}</span>
                        )}
                      </div>
                      <div className="truncate text-sm font-extrabold">{p3.nome}</div>
                      <div className="mt-1 text-base font-black text-yellow-300">{p3.pontuacao} pts</div>
                      <div className="text-[11px] font-bold text-amber-200">⭐ {p3.xp_total} XP</div>
                      {p3.data_inicio && (
                        <div className="mt-0.5 text-[10px] text-blue-200">Desde {p3.data_inicio}</div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Lista Completa */}
            <div className="space-y-2.5">
              {data?.entradas.map((ent) => (
                <div
                  key={`${ent.posicao}-${ent.nome}`}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${ent.is_you
                      ? 'border-yellow-400 bg-blue-800/60 shadow-md'
                      : 'border-white/10 bg-white/5'
                    }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${ent.posicao === 1
                          ? 'bg-yellow-400 text-[#0b246b]'
                          : ent.posicao === 2
                            ? 'bg-blue-400 text-slate-950'
                            : ent.posicao === 3
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-white/15 text-white'
                        }`}
                    >
                      {ent.posicao}
                    </span>

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-blue-950 overflow-hidden">
                      {ent.avatar ? (
                        <img src={ent.avatar.img} alt={ent.avatar.nome} className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-sm font-black">{ent.nome.slice(0, 1).toUpperCase()}</span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="truncate font-extrabold text-sm sm:text-base">
                        {ent.nome}{' '}
                        {ent.cidade && (
                          <span className="font-normal text-xs text-blue-200">({ent.cidade})</span>
                        )}
                        {ent.is_you && (
                          <span className="ml-1.5 rounded-full bg-yellow-400 px-2 py-0.5 text-[10px] font-black text-[#0b246b]">
                            Você
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-blue-200">
                        ⭐ {ent.xp_total} XP {ent.data_inicio ? `• Desde ${ent.data_inicio}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-right font-black text-base sm:text-lg text-yellow-300">
                    {ent.pontuacao} pts
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
