const API_BASE = process.env.NEXT_PUBLIC_API_URL || '';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    credentials: 'include',
    cache: 'no-store',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Erro HTTP ${res.status}: ${text || res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getBootstrap: () => request<import('@/types/game').BootstrapData>('/api/v1/bootstrap/'),

  identificar: (payload: {
    nome: string;
    cidade: string;
    avatar_id: string;
    perfil_privado: boolean;
  }) =>
    request<{ ok: boolean; profile: import('@/types/game').PlayerProfile }>('/api/v1/identificar/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getQuestao: (operacao: string, nivel: number, numQuestao: number) =>
    request<import('@/types/game').QuestaoResponse>(
      `/api/v1/questao/${encodeURIComponent(operacao)}/?nivel=${nivel}&conta=${numQuestao}`
    ),

  responder: (payload: {
    resposta: string;
    tempo: number;
    modo: string;
  }) =>
    request<import('@/types/game').ResponderResponse>('/api/v1/responder/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  naoSei: () =>
    request<import('@/types/game').NaoSeiResponse>('/api/v1/nao-sei/', {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  salvarSessao: (payload: {
    operacao: string;
    modo: string;
    total_certas: number;
    total_erradas: number;
    xp_ganho: number;
    sequencia_maxima: number;
    tempo_medio: number;
    tempo_mais_rapido: number;
    questao_que_errou: string;
    nivel_atual: number;
  }) =>
    request<import('@/types/game').SalvarSessaoResponse>('/api/v1/salvar-sessao/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getResultado: (id: number | string) =>
    request<import('@/types/game').ResultadoSessao>(`/api/v1/resultado/${id}/`),

  getRanking: (op = 'sobrevivencia', modo = 'velocidade') =>
    request<import('@/types/game').RankingData>(
      `/api/v1/ranking/?op=${encodeURIComponent(op)}&modo=${encodeURIComponent(modo)}`
    ),

  getPerfil: () => request<import('@/types/game').PerfilData>('/api/v1/perfil/'),

  salvarPerfil: (payload: {
    nome_exibicao: string;
    cidade: string;
    avatar_id: string;
    show_in_ranking: boolean;
  }) =>
    request<import('@/types/game').PerfilData>('/api/v1/perfil/', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  zerarPerfil: () =>
    request<{ ok: boolean; profile: import('@/types/game').PlayerProfile }>('/api/v1/perfil/zerar/', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
};
