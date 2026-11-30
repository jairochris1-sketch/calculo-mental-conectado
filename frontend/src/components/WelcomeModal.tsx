'use client';

import { useState } from 'react';
import { AvatarInfo } from '@/types/game';
import { CIDADES_SERGIPE } from '@/lib/cidades';
import { api } from '@/lib/api';

interface WelcomeModalProps {
  avatares: AvatarInfo[];
  onCompleted: () => void;
}

export function WelcomeModal({ avatares, onCompleted }: WelcomeModalProps) {
  const [nome, setNome] = useState('');
  const [cidade, setCidade] = useState('Aracaju');
  const [avatarId, setAvatarId] = useState<string>('none');
  const [perfilPrivado, setPerfilPrivado] = useState(false);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) {
      setErro('Informe seu nome ou apelido.');
      return;
    }
    setSaving(true);
    setErro('');
    try {
      await api.identificar({
        nome: nome.trim(),
        cidade,
        avatar_id: avatarId === 'none' ? '' : avatarId,
        perfil_privado: perfilPrivado,
      });
      onCompleted();
    } catch {
      setErro('Não foi possível salvar agora. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
        <div className="mb-4 text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#143ba4] to-[#0f2e85] text-2xl text-yellow-300 shadow">
            ⚡
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">Bem-vindo ao Cálculo Mental!</h2>
          <p className="mt-1 text-sm text-slate-500">
            Personalize seu perfil para acompanhar sua evolução.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Nome ou Apelido
            </label>
            <input
              type="text"
              maxLength={60}
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Maria Silva"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Cidade (Sergipe)
            </label>
            <select
              value={cidade}
              onChange={(e) => setCidade(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium outline-none focus:border-blue-600"
            >
              {CIDADES_SERGIPE.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Avatar (opcional)
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setAvatarId('none')}
                  className={`rounded-full px-2.5 py-1 text-xs font-bold border transition ${avatarId === 'none'
                      ? 'border-slate-900 bg-slate-200 text-slate-900'
                      : 'border-slate-300 bg-slate-50 text-slate-600'
                    }`}
                >
                  👤 Manter inicial
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (avatares.length) {
                      const rand = avatares[Math.floor(Math.random() * avatares.length)];
                      setAvatarId(rand.id);
                    }
                  }}
                  className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700"
                >
                  🎲 Aleatório
                </button>
              </div>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {avatares.map((av) => {
                const selected = avatarId === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    title={av.nome}
                    onClick={() => setAvatarId(av.id)}
                    style={{ background: av.bg }}
                    className={`flex h-12 items-center justify-center rounded-xl p-1 transition ${selected ? 'ring-2 ring-slate-900 scale-105' : 'opacity-90 hover:opacity-100'
                      }`}
                  >
                    <img src={av.img} alt={av.nome} className="h-9 w-9 rounded-full" />
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <input
              type="checkbox"
              checked={perfilPrivado}
              onChange={(e) => setPerfilPrivado(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-blue-700"
            />
            <span className="text-xs text-slate-700 leading-relaxed">
              <strong className="block text-slate-900">🔒 Perfil privado (Modo Estudo)</strong>
              Não aparecer no ranking público — foco 100% no seu aprendizado.
            </span>
          </label>

          {erro && <p className="text-xs font-bold text-red-600">{erro}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-gradient-to-r from-[#143ba4] to-[#0f2e85] py-3 text-sm font-extrabold text-white shadow hover:brightness-110 disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Salvando...' : 'Começar a Treinar ⚡'}
          </button>
        </form>
      </div>
    </div>
  );
}
