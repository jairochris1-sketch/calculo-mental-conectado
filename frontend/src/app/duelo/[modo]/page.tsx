'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { sound } from '@/lib/sound';
import { Navbar } from '@/components/Navbar';

interface DueloQuestao {
  enunciado: string;
  opcoes: number[];
  correta: number;
}

function gerarQuestaoDuelo(): DueloQuestao {
  const ops = ['+', '-', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let a = Math.floor(Math.random() * 18) + 3;
  let b = Math.floor(Math.random() * 15) + 2;
  let correta = 0;
  if (op === '+') correta = a + b;
  else if (op === '-') {
    if (b > a) [a, b] = [b, a];
    correta = a - b;
  } else {
    a = Math.floor(Math.random() * 11) + 2;
    b = Math.floor(Math.random() * 11) + 2;
    correta = a * b;
  }
  const set = new Set<number>([correta]);
  while (set.size < 3) {
    const delta = Math.floor(Math.random() * 9) - 4;
    if (delta !== 0 && correta + delta >= 0) set.add(correta + delta);
  }
  return {
    enunciado: `${a} ${op} ${b} = ?`,
    opcoes: Array.from(set).sort(() => Math.random() - 0.5),
    correta,
  };
}

export default function DueloPage() {
  const params = useParams<{ modo: string }>();
  const isX3 = params?.modo === 'x3';
  const [pontos, setPontos] = useState<[number, number, number]>([0, 0, 0]);
  const [questao, setQuestao] = useState<DueloQuestao>(() => gerarQuestaoDuelo());
  const [status, setStatus] = useState<string>('Quem responder primeiro ganha +1 ponto!');
  const [vencedor, setVencedor] = useState<string | null>(null);
  const meta = 10;

  const responder = useCallback(
    (jogadorIdx: 0 | 1 | 2, valor: number) => {
      if (vencedor) return;
      if (valor === questao.correta) {
        sound.tocarAcerto();
        const novos: [number, number, number] = [...pontos] as [number, number, number];
        novos[jogadorIdx] += 1;
        setPontos(novos);
        if (novos[jogadorIdx] >= meta) {
          sound.tocarRecorde();
          setVencedor(`Jogador ${jogadorIdx + 1}`);
          setStatus(`🏆 Jogador ${jogadorIdx + 1} venceu a disputa!`);
        } else {
          setStatus(`✅ Jogador ${jogadorIdx + 1} pontuou!`);
          setQuestao(gerarQuestaoDuelo());
        }
      } else {
        sound.tocarErro();
        setStatus(`❌ Jogador ${jogadorIdx + 1} errou!`);
      }
    },
    [pontos, questao, vencedor]
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (vencedor) return;
      const k = e.key.toLowerCase();
      if (k === 'a') responder(0, questao.opcoes[0]);
      if (k === 'l') responder(1, questao.opcoes[0]);
      if (isX3 && (k === '5' || k === 'g')) responder(2, questao.opcoes[0]);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isX3, questao, responder, vencedor]);

  return (
    <div className="min-h-screen bg-[#143ba4] text-white pb-12 md:pl-64">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 pt-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl sm:text-2xl font-black">
            {isX3 ? '⚡ Batalha Tripla X3' : '⚔️ Duelo X1'}
          </h1>
          <Link href="/" className="rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold hover:bg-white/20">
            ← Voltar
          </Link>
        </div>

        <div className="rounded-3xl border border-white/25 bg-[#0f2e85] p-6 text-center shadow-xl">
          <p className="text-xs font-bold uppercase tracking-wider text-yellow-300">
            Primeiro a {meta} pontos vence
          </p>
          <div className="my-4 text-4xl sm:text-5xl font-black">{questao.enunciado}</div>
          <p className="text-sm font-bold text-blue-100">{status}</p>
          {vencedor && (
            <button
              onClick={() => {
                setPontos([0, 0, 0]);
                setVencedor(null);
                setQuestao(gerarQuestaoDuelo());
                setStatus('Nova partida iniciada!');
              }}
              className="mt-4 rounded-xl bg-yellow-400 px-5 py-2.5 text-sm font-black text-[#0b246b] cursor-pointer"
            >
              Jogar Revanche 🔄
            </button>
          )}
        </div>

        <div className={`grid gap-4 ${isX3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
          {(isX3 ? ([0, 1, 2] as const) : ([0, 1] as const)).map((idx) => (
            <div key={idx} className="rounded-2xl border border-white/15 bg-white/5 p-5 text-center space-y-3">
              <div className="text-sm font-extrabold text-blue-200">Jogador {idx + 1}</div>
              <div className="text-3xl font-black text-yellow-300">{pontos[idx]} pts</div>
              <div className="grid grid-cols-3 gap-2">
                {questao.opcoes.map((opt) => (
                  <button
                    key={opt}
                    disabled={!!vencedor}
                    onClick={() => responder(idx, opt)}
                    className="rounded-xl bg-blue-700 py-3 text-lg font-black hover:bg-blue-600 active:scale-95 cursor-pointer"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
