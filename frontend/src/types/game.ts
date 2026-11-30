export interface AvatarInfo {
  id: string;
  emoji: string;
  img: string;
  nome: string;
  bg: string;
}

export interface PlayerProfile {
  username: string;
  display_name: string;
  nome_exibicao: string;
  cidade: string;
  avatar_id: string;
  avatar: AvatarInfo | null;
  avatar_initial: string;
  xp_total: number;
  show_in_ranking: boolean;
  identificado: boolean;
  created_at: string;
  nivel_nome: string;
  proximo_nivel: string;
  meta_xp: number;
  progresso_pct: number;
  records: {
    soma: number;
    subtracao: number;
    multiplicacao: number;
    divisao: number;
    sobrevivencia: number;
  };
  niveis: {
    soma: number;
    subtracao: number;
    multiplicacao: number;
    divisao: number;
  };
}

export interface OperacaoCard {
  slug: string;
  nome: string;
  icone: string;
  descricao: string;
  nivel: number | null;
  record: number;
  cor: string;
}

export interface ModoCard {
  slug: string;
  nome: string;
  descricao: string;
  icone: string;
  cor: string;
}

export interface DesempenhoOperacao {
  slug: string;
  nome: string;
  icone: string;
  acertos: number;
  erros: number;
  nao_sei: number;
  taxa: number | null;
  status_label: string;
  status_cls: 'strong' | 'mid' | 'weak' | 'neutral';
}

export interface DiagnosticoBase {
  total_partidas: number;
  total_acertos: number;
  total_erros: number;
  total_nao_sei: number;
  precisao_pct: number;
  tempo_medio: string;
  pendentes_revisao: number;
  dominadas_revisao: number;
  desempenho_ops: DesempenhoOperacao[];
  dicas: string[];
  cta_op: [string, string] | null;
}

export interface BootstrapData {
  profile: PlayerProfile;
  operacoes: OperacaoCard[];
  modos_tabuada: ModoCard[];
  modos_multiplayer: ModoCard[];
  dias_estudo: number;
  melhor_tempo: string;
  melhor_sequencia: number;
  sessoes_hoje: number;
  total_acertos: number;
  total_erros: number;
  precisa_identificar: boolean;
  avatares: AvatarInfo[];
  diagnostico: DiagnosticoBase;
}

export interface PassosAprendizado {
  passo1_titulo: string;
  passo1_texto: string;
  passo1_exemplo?: string;
  passo2_titulo: string;
  passo2_texto: string;
}

export interface QuestaoResponse {
  expressao: string;
  nivel: number;
  dica?: string;
  resposta: number;
  operacao: string;
  revisao?: boolean;
  passos?: PassosAprendizado;
}

export interface ResponderResponse {
  correto: boolean;
  resposta_correta: number;
  xp_ganho: number;
  expressao: string;
  passos?: PassosAprendizado;
}

export interface NaoSeiResponse {
  ok: boolean;
  expressao: string;
  resposta_correta: number;
  explicacao?: string;
  passos?: PassosAprendizado;
  xp_aprendizado: number;
  operacao: string;
}

export interface SalvarSessaoResponse {
  ok: boolean;
  novo_recorde: boolean;
  recorde: number;
  xp_total: number;
  nivel_novo: number;
  sessao_id: number;
}

export interface RankingEntrada {
  posicao: number;
  nome: string;
  cidade: string;
  avatar: AvatarInfo | null;
  pontuacao: number;
  xp_total: number;
  data_inicio: string;
  is_you: boolean;
}

export interface RankingData {
  ok: boolean;
  operacao_ativa: string;
  modo_ativo: string;
  entradas: RankingEntrada[];
  display_name: string;
  cidade: string;
  data_inicio: string;
  motivacao: string;
  avatar: AvatarInfo | null;
  show_in_ranking: boolean;
  user_pos: number | null;
  user_recorde: number;
  user_melhor_tempo: string;
  user_dias_seguidos: number;
  user_nivel_num: string;
  user_xp_atual: number;
  user_xp_proximo: number;
  user_progresso_pct: number;
}

export interface SessaoHistorico {
  id: number;
  operacao: string;
  operacao_nome: string;
  modo: string;
  total_certas: number;
  xp_ganho: number;
  novo_recorde: boolean;
  created_at: string;
}

export interface PerfilData {
  ok: boolean;
  profile: PlayerProfile;
  avatares: AvatarInfo[];
  sessoes: SessaoHistorico[];
}

export interface ResultadoSessao {
  id: number;
  operacao: string;
  operacao_nome: string;
  modo: string;
  xp_ganho: number;
  total_certas: number;
  total_erradas: number;
  sequencia_maxima: number;
  tempo_medio: number;
  tempo_mais_rapido: number;
  novo_recorde: boolean;
  questao_que_errou: string;
  created_at: string;
}
