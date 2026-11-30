'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { ResultadoSessao } from '@/types/game';
import { Navbar } from '@/components/Navbar';

export default function ResultadoPage() {
  const params = useParams<{ id: string }>();
  const [sessao, setSessao] = useState<ResultadoSessao | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    api
      .getResultado(params.id)
      .then(setSessao)
      .finally(() => setLoading(false));
  }, [params?.id]);

  return (
    <div className="min-h-screen bg-slate-50 pb-12 md:pl-64">
      <Navbar />
      <main className="mx-auto max-w-xl px-4 pt-10">
        {loading ? (
          <div className="rounded-2xl bg-white p-8 text-center text-sm font-semibold text-slate-600 shadow-sm">
            Carregando resultado...
          </div>
        ) : !sessao ? (
          <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
            <p className="font-bold text-slate-800">Resultado não encontrado.</p>
            <Link href="/" className="mt-4 inline-block rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white">
              Voltar ao Início
            </Link>
          </div>
        ) : (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 text-center shadow-md space-y-5">
            <div className="text-4xl">{sessao.novo_recorde ? '🏆' : sessao.total_certas > 0 ? '🎯' : '📘'}</div>
            <div>
              <h1 className="text-2xl font-black text-slate-900">
                {sessao.operacao === 'sobrevivencia' ? 'Maratona Concluída!' : 'Treino Concluído!'}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                {sessao.operacao_nome} · {sessao.modo === 'brutal' ? 'Modo Intensivo' : sessao.modo}
              </p>
            </div>

            {sessao.novo_recorde && (
              <div className="inline-block rounded-full bg-amber-100 px-4 py-1 text-xs font-black text-amber-800">
                🎉 Novo Recorde Pessoal!
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-left">
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-xs font-semibold text-slate-500">Acertos</div>
                <div className="text-2xl font-black text-emerald-600">{sessao.total_certas}</div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-xs font-semibold text-slate-500">XP Ganho</div>
                <div className="text-2xl font-black text-blue-700">+{sessao.xp_ganho} XP</div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-xs font-semibold text-slate-500">📈 Maior Sequência</div>
                <div className="text-2xl font-black text-slate-900">{sessao.sequencia_maxima}</div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="text-xs font-semibold text-slate-500">⏱️ Tempo Médio</div>
                <div className="text-2xl font-black text-slate-900">{sessao.tempo_medio}s</div>
              </div>
            </div>

            {sessao.questao_que_errou && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                Ponto de atenção: {sessao.questao_que_errou}
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href={`/jogar/${sessao.operacao}/${sessao.modo}`}
                className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-blue-800"
              >
                Jogar Novamente 🔄
              </Link>
              <Link
                href="/"
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Painel Inicial
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
