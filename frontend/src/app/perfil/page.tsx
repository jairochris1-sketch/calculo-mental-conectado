'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { PerfilData } from '@/types/game';
import { Navbar } from '@/components/Navbar';

export default function PerfilPage() {
  const [data, setData] = useState<PerfilData | null>(null);
  const [loading, setLoading] = useState(true);
  const [nome, setNome] = useState('');
  const [cidade, setCidade] = useState('');
  const [avatarId, setAvatarId] = useState<string>('none');
  const [showInRanking, setShowInRanking] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ tipo: 'salvo' | 'zerado'; texto: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getPerfil();
      setData(res);
      setNome(res.profile.nome_exibicao || '');
      setCidade(res.profile.cidade || '');
      setAvatarId(res.profile.avatar?.id || 'none');
      setShowInRanking(res.profile.show_in_ranking);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await api.salvarPerfil({
        nome_exibicao: nome,
        cidade,
        avatar_id: avatarId,
        show_in_ranking: showInRanking,
      });
      setData(res);
      setMsg({ tipo: 'salvo', texto: '✅ Alterações salvas com sucesso!' });
    } finally {
      setSaving(false);
    }
  }

  async function handleZerar() {
    setResetting(true);
    setMsg(null);
    try {
      await api.zerarPerfil();
      setConfirmReset(false);
      await load();
      setMsg({ tipo: 'zerado', texto: '🔄 Seus resultados foram zerados! Você pode recomeçar do zero.' });
    } finally {
      setResetting(false);
    }
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-slate-50 ">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-12 text-center text-sm font-semibold text-slate-600">
          Carregando perfil...
        </main>
      </div>
    );
  }

  const { profile, avatares, sessoes } = data;

  return (
    <div className="min-h-screen bg-slate-50 pb-14 ">
      <Navbar xpTotal={profile.xp_total} />

      <main className="mx-auto max-w-3xl px-4 pt-6 space-y-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
          {/* Hero Perfil */}
          <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-gradient-to-r from-[#143ba4] to-[#0f2e85] p-5 text-white">
            {profile.avatar ? (
              <img
                src={profile.avatar.img}
                alt={profile.avatar.nome}
                className="h-16 w-16 rounded-full border-2 border-yellow-400 object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-yellow-400 bg-white/15 text-2xl font-black text-yellow-300">
                {profile.display_name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold">{profile.display_name}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs sm:text-sm text-blue-100">
                <span>⚡ {profile.xp_total} XP total</span>
                {profile.cidade && <span>· 📍 {profile.cidade}</span>}
                {!profile.show_in_ranking && (
                  <span className="rounded-full bg-yellow-400/20 px-2.5 py-0.5 text-xs font-bold text-yellow-300">
                    🔒 Modo Estudo Privado
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Recordes */}
          <div>
            <h2 className="mb-3 text-base font-extrabold text-slate-900">🏆 Seus Recordes</h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { icone: '➕', nome: 'Soma', val: profile.records.soma, nivel: profile.niveis.soma },
                { icone: '➖', nome: 'Subtração', val: profile.records.subtracao, nivel: profile.niveis.subtracao },
                { icone: '✖️', nome: 'Multiplicação', val: profile.records.multiplicacao, nivel: profile.niveis.multiplicacao },
                { icone: '➗', nome: 'Divisão', val: profile.records.divisao, nivel: profile.niveis.divisao },
                { icone: '🎯', nome: 'Maratona', val: profile.records.sobrevivencia, nivel: null },
              ].map((r) => (
                <div key={r.nome} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                  <div className="text-xl">{r.icone}</div>
                  <div className="text-xs font-bold text-slate-600 mt-1">{r.nome}</div>
                  <div className="text-xl font-black text-slate-900">{r.val}</div>
                  {r.nivel !== null && (
                    <div className="text-[11px] font-semibold text-blue-700">Nível {r.nivel}</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Personalização */}
          <div className="border-t border-slate-200 pt-5">
            <h2 className="mb-3 text-base font-extrabold text-slate-900">
              ⚙️ Personalizar Perfil &amp; Ranking
            </h2>

            {msg && (
              <div
                className={`mb-4 rounded-xl border px-4 py-2.5 text-sm font-bold ${
                  msg.tipo === 'salvo'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-blue-300 bg-blue-50 text-blue-800'
                }`}
              >
                {msg.texto}
              </div>
            )}

            <form onSubmit={handleSalvar} className="space-y-4">
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-700">Avatar no Ranking (opcional):</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAvatarId('none')}
                      className={`rounded-full border px-3 py-1 text-xs font-bold cursor-pointer ${
                        avatarId === 'none'
                          ? 'border-slate-900 bg-slate-200 text-slate-900'
                          : 'border-slate-300 bg-slate-100 text-slate-700'
                      }`}
                    >
                      👤 Manter inicial/foto
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (avatares.length) {
                          const rand = avatares[Math.floor(Math.random() * avatares.length)];
                          setAvatarId(rand.id);
                        }
                      }}
                      className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 cursor-pointer"
                    >
                      🎲 Aleatório
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-2.5 max-w-sm">
                  {avatares.map((av) => {
                    const selected = avatarId === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        title={av.nome}
                        onClick={() => setAvatarId(av.id)}
                        style={{ background: av.bg }}
                        className={`flex h-14 items-center justify-center rounded-xl p-1 transition cursor-pointer ${
                          selected ? 'ring-2 ring-slate-900 scale-105' : ''
                        }`}
                      >
                        <img src={av.img} alt={av.nome} className="h-11 w-11 rounded-full" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  maxLength={60}
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Seu nome no ranking"
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                />
                <input
                  type="text"
                  maxLength={80}
                  value={cidade}
                  onChange={(e) => setCidade(e.target.value)}
                  placeholder="Sua cidade (Sergipe)"
                  className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 font-bold text-sm text-slate-900">
                <input
                  type="checkbox"
                  checked={showInRanking}
                  onChange={(e) => setShowInRanking(e.target.checked)}
                  className="h-4 w-4 accent-blue-700"
                />
                <span>Aparecer no ranking público 🏆</span>
              </label>
              <p className="text-xs text-slate-500 leading-relaxed">
                Se desativado, seu perfil fica <strong>privado (Modo Estudo)</strong>: seu progresso, XP e revisões continuam sendo salvos normalmente, mas você não participa de competições nem aparece no ranking público.
              </p>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-extrabold text-white shadow hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </form>
          </div>

          {/* Histórico */}
          <div className="border-t border-slate-200 pt-5">
            <h2 className="mb-3 text-base font-extrabold text-slate-900">📊 Últimas partidas</h2>
            {sessoes.length > 0 ? (
              <div className="space-y-2">
                {sessoes.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs sm:text-sm"
                  >
                    <span className="font-bold text-slate-800">{s.operacao_nome}</span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 border border-slate-200">
                      {s.modo === 'brutal' ? 'Intensivo' : s.modo}
                    </span>
                    <span className="font-bold text-emerald-700">✅ {s.total_certas}</span>
                    <span className="font-bold text-blue-700">+{s.xp_ganho} XP</span>
                    {s.novo_recorde && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                        🏆 Recorde!
                      </span>
                    )}
                    <span className="text-xs text-slate-500">{s.created_at}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Jogue sua primeira partida para ver o histórico! 🎯</p>
            )}
          </div>

          {/* Zerar Resultados / Recomeçar */}
          <div className="border-t border-slate-200 pt-5">
            <h2 className="text-base font-extrabold text-red-700">🔄 Recomeçar do Zero</h2>
            <p className="mt-1 mb-3 text-xs sm:text-sm text-slate-500 leading-relaxed">
              Zera apenas o <strong>seu</strong> XP, recordes, níveis, histórico de partidas e revisões pendentes. Seu nome, cidade e avatar são mantidos.
            </p>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-100 cursor-pointer"
              >
                🗑️ Zerar meus resultados
              </button>
            ) : (
              <div className="rounded-xl border border-red-300 bg-red-50 p-4">
                <p className="mb-3 text-sm font-bold text-red-900">
                  Tem certeza? Essa ação não pode ser desfeita.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={resetting}
                    onClick={handleZerar}
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                  >
                    {resetting ? 'Zerando...' : 'Sim, zerar tudo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
