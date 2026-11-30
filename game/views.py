from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.models import User
from django.http import JsonResponse
from django.views.decorators.http import require_POST
from django.views.decorators.cache import never_cache
from django.db import transaction
from django.db.models import Avg, Sum
import json
import random
import uuid

from .models import (
    PlayerProfile, GameSession, RankingEntry,
    QuestaoAprendida, DificuldadeOperacao,
    AVATARES_DISPONIVEIS, AVATARES_MAP,
)
from .engine import gerar_questao, avaliar_resposta, calcular_xp


# ─── Home / Painel de Treinamento ──────────────────────────────────────────────
def home_view(request):
    user = _get_current_or_guest_user(request)
    profile = _get_or_create_profile(user)

    # 1. Operações Básicas
    operacoes = [
        {
            'slug': 'soma', 'nome': 'Soma', 'icone': '➕',
            'descricao': 'Do 3+7 às somas de 3 dígitos em cadeia',
            'nivel': profile.nivel_soma, 'record': profile.record_soma,
            'cor': 'azul',
        },
        {
            'slug': 'subtracao', 'nome': 'Subtração', 'icone': '➖',
            'descricao': 'Do 9−4 ao cálculo de troco encadeado',
            'nivel': profile.nivel_subtracao, 'record': profile.record_subtracao,
            'cor': 'vermelho',
        },
        {
            'slug': 'multiplicacao', 'nome': 'Multiplicação', 'icone': '✖️',
            'descricao': 'Multiplicação rápida e quebra distributiva',
            'nivel': profile.nivel_multiplicacao, 'record': profile.record_multiplicacao,
            'cor': 'verde',
        },
        {
            'slug': 'divisao', 'nome': 'Divisão', 'icone': '➗',
            'descricao': 'Sempre exata, do reflexo à decomposição posicional',
            'nivel': profile.nivel_divisao, 'record': profile.record_divisao,
            'cor': 'roxo',
        },
        {
            'slug': 'sobrevivencia', 'nome': 'Maratona de Cálculo', 'icone': '🎯',
            'descricao': 'Treine seu raciocínio, ganhe velocidade e desenvolva sua agilidade matemática.',
            'nivel': None, 'record': profile.record_sobrevivencia,
            'cor': 'dourado',
        },
    ]

    # 2. Modos Didáticos de Tabuada
    modos_tabuada = [
        {
            'slug': 'tabuada', 'nome': 'Mestre da Tabuada (1 ao 12)',
            'descricao': 'Aprenda os macetes do 9, 8, 5, 4 e dobre sua velocidade de reflexo',
            'icone': '📐', 'cor': 'dourado',
        },
        {
            'slug': 'tabuada_inversa', 'nome': 'Tabuada Inversa (Lacunas)',
            'descricao': 'Ex: 7 × [ ? ] = 56. Fortaleça a memória de trabalho e fixação definitiva',
            'icone': '🧩', 'cor': 'verde',
        },
    ]

    # 3. Multiplayer Local (X1 e X3)
    modos_multiplayer = [
        {
            'slug': 'x1', 'nome': 'Duelo X1 (2 Jogadores)',
            'descricao': 'Dispute no mesmo teclado ou celular! P1 (A) vs P2 (L)',
            'icone': '⚔️', 'cor': 'azul',
        },
        {
            'slug': 'x3', 'nome': 'Batalha Tripla X3 (3 Jogadores)',
            'descricao': 'Batalha frenética para 3 pessoas: P1 (A), P2 (L) e P3 (NumLock 5)',
            'icone': '⚡', 'cor': 'dourado',
        },
    ]

    # 4. Métricas para o Dashboard Inicial
    xp = profile.xp_total
    if xp < 500:
        nivel_nome, proximo_nivel, meta_xp = 'Iniciante', 'Aprendiz', 500
    elif xp < 2000:
        nivel_nome, proximo_nivel, meta_xp = 'Aprendiz', 'Expert', 2000
    elif xp < 5000:
        nivel_nome, proximo_nivel, meta_xp = 'Expert', 'Mestre', 5000
    else:
        nivel_nome, proximo_nivel, meta_xp = 'Mestre', 'Lenda', 10000

    progresso_pct = min(100, int((xp / meta_xp) * 100)) if meta_xp > 0 else 0
    dias_estudo = GameSession.objects.filter(user=user).dates('created_at', 'day').count()
    melhor_sessao = GameSession.objects.filter(user=user, tempo_mais_rapido__gt=0).order_by('tempo_mais_rapido').first()
    melhor_tempo = f"{melhor_sessao.tempo_mais_rapido:.1f}s" if melhor_sessao else "—"
    diagnostico = _diagnostico_base_matematica(user)
    if profile.nome_exibicao:
        display_name = profile.nome_exibicao
    elif user.username.startswith("visitante_") or user.username == "Conectado":
        display_name = "Concurseiro"
    else:
        display_name = user.username

    return render(request, 'game/home.html', {
        'profile': profile,
        'operacoes': operacoes,
        'modos_tabuada': modos_tabuada,
        'modos_multiplayer': modos_multiplayer,
        'current_user': user,
        'nivel_nome': nivel_nome,
        'proximo_nivel': proximo_nivel,
        'meta_xp': meta_xp,
        'progresso_pct': progresso_pct,
        'dias_estudo': dias_estudo,
        'melhor_tempo': melhor_tempo,
        'display_name': display_name,
        'precisa_identificar': not profile.identificado,
        'avatares': AVATARES_DISPONIVEIS,
        'diagnostico': diagnostico,
    })


# ─── Jogo Individual ──────────────────────────────────────────────────────────
def game_view(request, operacao, modo='velocidade'):
    user = _get_current_or_guest_user(request)
    profile = _get_or_create_profile(user)
    nivel = profile.get_nivel(operacao)
    record = profile.get_record(operacao)

    modos = ['tranquilo', 'velocidade', 'brutal']
    if modo not in modos:
        modo = 'velocidade'

    tempo_limite = {'tranquilo': 0, 'velocidade': 15, 'brutal': 8}.get(modo, 15)
    modo_nome = {'tranquilo': 'Tranquilo', 'velocidade': 'Velocidade', 'brutal': 'Intensivo'}.get(modo, modo.title())

    return render(request, 'game/game.html', {
        'operacao': operacao,
        'operacao_nome': _nome_operacao(operacao),
        'modo': modo,
        'modo_nome': modo_nome,
        'nivel': nivel,
        'record': record,
        'tempo_limite': tempo_limite,
        'profile': profile,
        'current_user': user,
    })


# ─── Multiplayer Local X1 e X3 ────────────────────────────────────────────────
def multiplayer_view(request, modo_multi='x1'):
    if modo_multi not in ['x1', 'x3']:
        modo_multi = 'x1'

    return render(request, 'game/multiplayer.html', {
        'modo_multi': modo_multi,
    })


# ─── API: Gerar Cálculo ───────────────────────────────────────────────────────
def api_questao(request, operacao):
    nivel = int(request.GET.get('nivel', 1))
    conta = int(request.GET.get('conta', 1))
    user = _get_current_or_guest_user(request)

    # Regra 4: Questões aprendidas podem voltar futuramente (25% de chance após a 2ª conta)
    questao = None
    if conta > 2 and random.random() < 0.25:
        qs = QuestaoAprendida.objects.filter(user=user, revisada_com_acerto=False)
        if operacao != 'sobrevivencia':
            qs = qs.filter(operacao=operacao)
        pendente = qs.order_by('ultima_vez').first()
        if pendente:
            try:
                passos = json.loads(pendente.passos_json) if pendente.passos_json else {}
            except (json.JSONDecodeError, ValueError):
                passos = {}
            questao = {
                'expressao': pendente.expressao,
                'resposta': pendente.resposta,
                'operacao': pendente.operacao,
                'nivel': nivel,
                'explicacao': '',
                'passos': passos,
                'dica': 'Questão revisada! Mostre que você aprendeu.',
                'revisao': True,
            }

    if not questao:
        questao = gerar_questao(operacao, nivel)
        questao['revisao'] = False

    request.session['questao_atual'] = questao
    return JsonResponse({
        'expressao': questao['expressao'],
        'nivel': questao.get('nivel', 1),
        'dica': questao.get('dica', ''),
        'resposta': questao['resposta'],
        'operacao': questao.get('operacao', operacao),
        'passos': questao.get('passos', {}),
        'revisao': questao.get('revisao', False),
    })


# ─── API: Não Sei (Explicação Passo a Passo + Registro Pedagógico) ───────────
@require_POST
def api_nao_sei(request):
    questao = request.session.get('questao_atual')
    if not questao:
        return JsonResponse({'erro': 'Nenhum cálculo ativo'}, status=400)

    user = _get_current_or_guest_user(request)
    profile = _get_or_create_profile(user)
    op = questao.get('operacao', 'soma')
    expressao = questao.get('expressao', '')
    resposta = int(questao.get('resposta', 0))
    passos = questao.get('passos', {})
    xp_aprendizado = 2  # Incentivo simbólico por estudar (menor que acerto independente)

    with transaction.atomic():
        aprendida, created = QuestaoAprendida.objects.get_or_create(
            user=user,
            operacao=op,
            expressao=expressao,
            defaults={
                'resposta': resposta,
                'passos_json': json.dumps(passos, ensure_ascii=False),
                'vezes_nao_sei': 1,
                'revisada_com_acerto': False,
            },
        )
        if not created:
            aprendida.vezes_nao_sei += 1
            aprendida.revisada_com_acerto = False
            aprendida.passos_json = json.dumps(passos, ensure_ascii=False)
            aprendida.save()

        dif, _ = DificuldadeOperacao.objects.get_or_create(user=user, operacao=op)
        dif.total_nao_sei += 1
        dif.save()

        profile.xp_total += xp_aprendizado
        profile.save()

    return JsonResponse({
        'ok': True,
        'expressao': expressao,
        'resposta_correta': resposta,
        'passos': passos,
        'explicacao': questao.get('explicacao', ''),
        'xp_aprendizado': xp_aprendizado,
        'operacao': op,
    })


# ─── API: Responder Cálculo ──────────────────────────────────────────────────
@require_POST
def api_responder(request):
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({'erro': 'JSON inválido'}, status=400)

    questao = request.session.get('questao_atual')
    if not questao:
        return JsonResponse({'erro': 'Nenhum cálculo ativo'}, status=400)

    resposta = data.get('resposta', '')
    tempo = float(data.get('tempo', 10))
    modo = data.get('modo', 'velocidade')

    resultado = avaliar_resposta(resposta, questao, tempo, modo)
    user = _get_current_or_guest_user(request)
    profile = _get_or_create_profile(user)
    op = questao.get('operacao', 'soma')

    with transaction.atomic():
        dif, _ = DificuldadeOperacao.objects.get_or_create(user=user, operacao=op)
        if resultado['correto']:
            dif.total_acertos += 1
            profile.xp_total += resultado['xp_ganho']
            profile.save()
            # Se era questão aprendida sendo revisada, marca como dominada
            QuestaoAprendida.objects.filter(
                user=user,
                operacao=op,
                expressao=questao.get('expressao', ''),
                revisada_com_acerto=False,
            ).update(revisada_com_acerto=True)
        else:
            dif.total_erros += 1
        dif.save()

    return JsonResponse(resultado)


# ─── API: Salvar Sessão Completa ─────────────────────────────────────────────
@require_POST
def api_salvar_sessao(request):
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({'erro': 'JSON inválido'}, status=400)

    operacao = data.get('operacao', 'soma')
    modo = data.get('modo', 'velocidade')
    total_certas = int(data.get('total_certas', 0))
    total_erradas = int(data.get('total_erradas', 0))
    xp_ganho = int(data.get('xp_ganho', 0))
    sequencia_max = int(data.get('sequencia_maxima', 0))
    tempo_medio = float(data.get('tempo_medio', 0))
    tempo_mais_rapido = float(data.get('tempo_mais_rapido', 0))
    questao_errou = data.get('questao_que_errou', '')
    nivel_atual = int(data.get('nivel_atual', 1))

    user = _get_current_or_guest_user(request)
    profile = _get_or_create_profile(user)

    with transaction.atomic():
        novo_recorde = False
        recorde_atual = profile.get_record(operacao)
        if total_certas > recorde_atual:
            novo_recorde = True
            profile.set_record(operacao, total_certas)

        nivel_novo = max(nivel_atual, min(100, profile.get_nivel(operacao) + (1 if total_certas >= 5 else 0)))
        profile.set_nivel(operacao, nivel_novo)
        profile.xp_total += xp_ganho
        profile.save()

        sessao = GameSession.objects.create(
            user=user,
            operacao=operacao,
            modo=modo,
            xp_ganho=xp_ganho,
            total_certas=total_certas,
            total_erradas=total_erradas,
            sequencia_maxima=sequencia_max,
            tempo_medio=round(tempo_medio, 1),
            tempo_mais_rapido=round(tempo_mais_rapido, 1),
            novo_recorde=novo_recorde,
            questao_que_errou=questao_errou,
        )

        if profile.show_in_ranking:
            RankingEntry.objects.update_or_create(
                user=user,
                operacao=operacao,
                modo=modo,
                defaults={
                    'pontuacao': max(profile.get_record(operacao), total_certas),
                    'xp_total': profile.xp_total,
                },
            )

    return JsonResponse({
        'ok': True,
        'novo_recorde': novo_recorde,
        'recorde': profile.get_record(operacao),
        'xp_total': profile.xp_total,
        'nivel_novo': nivel_novo,
        'sessao_id': sessao.id,
    })


# ─── Resultado Final ─────────────────────────────────────────────────────────
def resultado_view(request, sessao_id):
    user = _get_current_or_guest_user(request)
    sessao = get_object_or_404(GameSession, id=sessao_id, user=user)
    profile = _get_or_create_profile(user)
    return render(request, 'game/resultado.html', {
        'sessao': sessao,
        'profile': profile,
        'operacao_nome': _nome_operacao(sessao.operacao),
    })


# ─── Ranking Global & Semanal (Estilo Oficial Conectado) ────────────────
def _montar_dados_ranking(request, operacao: str, modo: str) -> dict:
    user = _get_current_or_guest_user(request)
    profile = _get_or_create_profile(user)

    entradas_qs = (
        RankingEntry.objects
        .filter(operacao=operacao, modo=modo, user__profile__show_in_ranking=True)
        .select_related('user', 'user__profile')
        .order_by('-pontuacao', '-xp_total')
    )
    entradas = list(entradas_qs[:20])

    nomes_exemplo = [('Ana', 98), ('Carlos', 83), ('Mariana', 75), ('Lucas', 68), ('Beatriz', 54)]
    if len(entradas) < 3:
        for nome, pts in nomes_exemplo:
            if len(entradas) >= 5:
                break
            if not any(e.user.username.lower() == nome.lower() for e in entradas):
                fake_user, _ = User.objects.get_or_create(username=nome)
                fake_profile, _ = PlayerProfile.objects.get_or_create(user=fake_user)
                if fake_profile.xp_total == 0:
                    fake_profile.xp_total = pts * 12
                    fake_profile.save()
                RankingEntry.objects.get_or_create(
                    user=fake_user, operacao=operacao, modo=modo,
                    defaults={'pontuacao': pts, 'xp_total': pts * 12}
                )
        entradas = list(
            RankingEntry.objects
            .filter(operacao=operacao, modo=modo, user__profile__show_in_ranking=True)
            .select_related('user', 'user__profile')
            .order_by('-pontuacao', '-xp_total')[:20]
        )

    operacoes = ['soma', 'subtracao', 'multiplicacao', 'divisao', 'sobrevivencia', 'tabuada']
    modos = ['tranquilo', 'velocidade', 'brutal']

    user_recorde = profile.get_record(operacao)
    sessoes_user = GameSession.objects.filter(user=user)

    sessoes_com_tempo = sessoes_user.filter(tempo_mais_rapido__gt=0).order_by('tempo_mais_rapido')
    user_melhor_tempo = f"{sessoes_com_tempo.first().tempo_mais_rapido:.1f}" if sessoes_com_tempo.exists() else "—"
    user_dias_seguidos = sessoes_user.dates('created_at', 'day').count()

    lvl = max(1, (profile.xp_total // 500) + 1)
    user_nivel_num = f"{lvl:02d}"
    user_xp_atual = profile.xp_total
    user_xp_proximo = max(500, ((profile.xp_total // 500) + 1) * 500)
    user_progresso_pct = min(100, int((user_xp_atual / user_xp_proximo) * 100)) if user_xp_proximo > 0 else 0

    user_pts = user_recorde
    user_pos = None
    for i, ent in enumerate(entradas, start=1):
        if ent.user == user:
            user_pos = i
            user_pts = ent.pontuacao
            break

    if profile.nome_exibicao:
        display_name = profile.nome_exibicao
    elif user.username.startswith("visitante_") or user.username == "Conectado":
        display_name = "Concurseiro"
    else:
        display_name = user.username

    # Mensagem motivacional dinâmica para estimular a permanência no topo
    top1_pts = entradas[0].pontuacao if entradas else 0
    if not profile.show_in_ranking:
        motivacao = "🔒 Modo Estudo Privado ativo — você estuda no seu ritmo, sem participar de competições."
    elif user_pos == 1:
        motivacao = "👑 Você está em 1º lugar! Continue treinando para defender a liderança."
    elif user_pos is not None and top1_pts > user_pts:
        diff = top1_pts - user_pts
        motivacao = f"🚀 Faltam apenas {diff} pts para você alcançar o 1º lugar!"
    elif user_pos is not None:
        motivacao = "⚡ Excelente ritmo! Continue pontuando para subir no pódio."
    else:
        motivacao = "🎯 Faça sua primeira partida nesta modalidade para entrar na disputa pelo 1º lugar!"

    return {
        'entradas': entradas,
        'top3': entradas[:3],
        'operacao_ativa': operacao,
        'modo_ativo': modo,
        'operacoes': operacoes,
        'modos': modos,
        'profile': profile,
        'current_user': user,
        'display_name': display_name,
        'motivacao': motivacao,
        'user_pos': user_pos,
        'user_pts': user_pts,
        'user_recorde': user_recorde,
        'user_melhor_tempo': user_melhor_tempo,
        'user_dias_seguidos': user_dias_seguidos,
        'user_nivel_num': user_nivel_num,
        'user_xp_atual': user_xp_atual,
        'user_xp_proximo': user_xp_proximo,
        'user_progresso_pct': min(100, max(15, user_progresso_pct)),
    }


@never_cache
def ranking_view(request):
    operacao = request.GET.get('op', 'sobrevivencia')
    modo = request.GET.get('modo', 'velocidade')
    ctx = _montar_dados_ranking(request, operacao, modo)
    return render(request, 'game/ranking.html', ctx)


@never_cache
def api_ranking_view(request):
    operacao = request.GET.get('op', 'sobrevivencia')
    modo = request.GET.get('modo', 'velocidade')
    ctx = _montar_dados_ranking(request, operacao, modo)
    user = ctx['current_user']
    profile = ctx['profile']

    entradas_json = []
    for i, ent in enumerate(ctx['entradas'], start=1):
        ent_profile = getattr(ent.user, 'profile', None)
        nome = (ent_profile.nome_exibicao if ent_profile and ent_profile.nome_exibicao else ent.user.username)
        cidade = (ent_profile.cidade if ent_profile and ent_profile.cidade else '')
        xp_real = ent_profile.xp_total if ent_profile else ent.xp_total
        data_inicio = ent_profile.created_at.strftime('%d/%m/%Y') if ent_profile and ent_profile.created_at else ''
        entradas_json.append({
            'posicao': i,
            'nome': nome,
            'cidade': cidade,
            'avatar': ent_profile.get_avatar() if ent_profile else None,
            'pontuacao': ent.pontuacao,
            'xp_total': xp_real,
            'data_inicio': data_inicio,
            'is_you': ent.user_id == user.id,
        })

    return JsonResponse({
        'ok': True,
        'entradas': entradas_json,
        'display_name': ctx['display_name'],
        'cidade': profile.cidade,
        'data_inicio': profile.created_at.strftime('%d/%m/%Y') if profile.created_at else '',
        'motivacao': ctx['motivacao'],
        'avatar': profile.get_avatar(),
        'show_in_ranking': profile.show_in_ranking,
        'user_pos': ctx['user_pos'],
        'user_recorde': ctx['user_recorde'],
        'user_melhor_tempo': ctx['user_melhor_tempo'],
        'user_dias_seguidos': ctx['user_dias_seguidos'],
        'user_nivel_num': ctx['user_nivel_num'],
        'user_xp_atual': ctx['user_xp_atual'],
        'user_xp_proximo': ctx['user_xp_proximo'],
        'user_progresso_pct': ctx['user_progresso_pct'],
    })


# ─── Perfil / Configurações ──────────────────────────────────────────────────
def perfil_view(request):
    user = _get_current_or_guest_user(request)
    profile = _get_or_create_profile(user)
    if request.method == 'POST':
        show = request.POST.get('show_in_ranking') == 'on'
        profile.show_in_ranking = show

        avatar_id = request.POST.get('avatar_id', '').strip()[:10]
        if avatar_id == 'none':
            profile.avatar_id = ''
        elif avatar_id in AVATARES_MAP:
            profile.avatar_id = avatar_id

        nome = request.POST.get('nome_exibicao', '').strip()[:60]
        if nome:
            profile.nome_exibicao = nome
            profile.avatar_initial = nome[:1].upper()
            profile.identificado = True

        cidade = request.POST.get('cidade', '').strip()[:80]
        if cidade:
            profile.cidade = cidade

        profile.save()
        if not show:
            RankingEntry.objects.filter(user=user).delete()
        return redirect('/perfil/?salvo=1')

    display_name = profile.nome_exibicao or (
        "Concurseiro" if user.username.startswith("visitante_") or user.username == "Conectado" else user.username
    )
    sessoes = GameSession.objects.filter(user=user).order_by('-created_at')[:10]
    return render(request, 'game/perfil.html', {
        'profile': profile,
        'sessoes': sessoes,
        'current_user': user,
        'display_name': display_name,
        'avatares': AVATARES_DISPONIVEIS,
        'salvo': request.GET.get('salvo') == '1',
        'zerado': request.GET.get('zerado') == '1',
    })


@require_POST
def perfil_zerar_view(request):
    """Zera apenas os resultados e o progresso do usuário atual para recomeçar."""
    user = _get_current_or_guest_user(request)
    profile = _get_or_create_profile(user)
    with transaction.atomic():
        profile.xp_total = 0
        profile.record_soma = 0
        profile.record_subtracao = 0
        profile.record_multiplicacao = 0
        profile.record_divisao = 0
        profile.record_sobrevivencia = 0
        profile.nivel_soma = 1
        profile.nivel_subtracao = 1
        profile.nivel_multiplicacao = 1
        profile.nivel_divisao = 1
        profile.save()

        GameSession.objects.filter(user=user).delete()
        RankingEntry.objects.filter(user=user).delete()
        QuestaoAprendida.objects.filter(user=user).delete()
        DificuldadeOperacao.objects.filter(user=user).delete()

    return redirect('/perfil/?zerado=1')


# ─── Identificação do Visitante ──────────────────────────────────────────────
@require_POST
def identificar_view(request):
    user = _get_current_or_guest_user(request)
    profile = _get_or_create_profile(user)
    nome = request.POST.get('nome', '').strip()[:60]
    cidade = request.POST.get('cidade', '').strip()[:80]
    avatar_id = request.POST.get('avatar_id', '').strip()[:10]
    if avatar_id not in AVATARES_MAP:
        avatar_id = ''
    if nome:
        privado = request.POST.get('perfil_privado') == 'on'
        profile.nome_exibicao = nome
        profile.cidade = cidade
        profile.avatar_id = avatar_id
        profile.avatar_initial = nome[:1].upper()
        profile.show_in_ranking = not privado
        profile.identificado = True
        profile.save()
        if privado:
            RankingEntry.objects.filter(user=user).delete()
    return redirect('home')


# ─── Helpers ──────────────────────────────────────────────────────────────────
def _get_current_or_guest_user(request):
    """
    Retorna o usuário autenticado da plataforma Django principal.
    Caso seja acessado anonimamente, cria/associa um usuário visitante único por sessão.
    """
    if hasattr(request, 'user') and request.user.is_authenticated:
        return request.user
    guest_username = request.session.get('guest_username')
    if guest_username:
        user = User.objects.filter(username=guest_username).first()
        if user:
            return user
    guest_username = f"visitante_{uuid.uuid4().hex[:10]}"
    user = User.objects.create(username=guest_username, first_name='Visitante')
    request.session['guest_username'] = guest_username
    return user


def _get_or_create_profile(user):
    profile, _ = PlayerProfile.objects.get_or_create(user=user)
    return profile


def _diagnostico_base_matematica(user) -> dict:
    """Calcula estatísticas reais de desempenho e gera dicas personalizadas."""
    sessoes_qs = GameSession.objects.filter(user=user)
    total_partidas = sessoes_qs.count()
    agg_sessao = sessoes_qs.aggregate(
        certas=Sum('total_certas'),
        erradas=Sum('total_erradas'),
        tempo_avg=Avg('tempo_medio'),
    )
    tempo_medio_val = agg_sessao['tempo_avg'] or 0.0
    tempo_medio_str = f"{tempo_medio_val:.1f}s" if tempo_medio_val > 0 else "—"

    difs = {
        d.operacao: d
        for d in DificuldadeOperacao.objects.filter(user=user)
    }

    ops_base = [
        ('soma', 'Soma', '➕'),
        ('subtracao', 'Subtração', '➖'),
        ('multiplicacao', 'Multiplicação', '✖️'),
        ('divisao', 'Divisão', '➗'),
        ('tabuada', 'Tabuada', '🧮'),
    ]

    desempenho_ops = []
    total_acertos = 0
    total_erros = 0
    total_nao_sei = 0
    op_mais_fraca = None
    menor_taxa = 101

    for slug, nome, icone in ops_base:
        d = difs.get(slug)
        acertos = d.total_acertos if d else 0
        erros = d.total_erros if d else 0
        nao_sei = d.total_nao_sei if d else 0
        total_acertos += acertos
        total_erros += erros
        total_nao_sei += nao_sei

        tentativas = acertos + erros
        if tentativas + nao_sei == 0:
            taxa = None
            status_label, status_cls = 'Não treinada', 'neutral'
        else:
            denom = tentativas + nao_sei
            taxa = int((acertos / denom) * 100) if denom > 0 else 0
            if taxa >= 85 and nao_sei <= 1:
                status_label, status_cls = 'Base Forte', 'strong'
            elif taxa >= 60:
                status_label, status_cls = 'Em Evolução', 'mid'
            else:
                status_label, status_cls = 'Reforçar Base', 'weak'

            if taxa < menor_taxa:
                menor_taxa = taxa
                op_mais_fraca = (slug, nome, taxa, erros, nao_sei)

        desempenho_ops.append({
            'slug': slug,
            'nome': nome,
            'icone': icone,
            'acertos': acertos,
            'erros': erros,
            'nao_sei': nao_sei,
            'taxa': taxa,
            'status_label': status_label,
            'status_cls': status_cls,
        })

    # Fallback caso tenha sessões antigas antes da criação de DificuldadeOperacao
    if total_acertos == 0 and total_erros == 0:
        total_acertos = agg_sessao['certas'] or 0
        total_erros = agg_sessao['erradas'] or 0

    denom_global = total_acertos + total_erros + total_nao_sei
    precisao_pct = int((total_acertos / denom_global) * 100) if denom_global > 0 else 0

    pendentes_revisao = QuestaoAprendida.objects.filter(user=user, revisada_com_acerto=False).count()
    dominadas_revisao = QuestaoAprendida.objects.filter(user=user, revisada_com_acerto=True).count()

    # Dicas personalizadas baseadas nos resultados reais
    dicas = []
    cta_op = None

    if denom_global == 0 and total_partidas == 0:
        dicas.append("Comece por Soma e Mestre da Tabuada no modo Tranquilo para construir reflexo sólido sem pressão.")
        dicas.append("Sempre que travar, clique em 'Não sei' para aprender o passo a passo e fixar o padrão mental.")
        cta_op = ('tabuada', 'Começar pela Tabuada')
    else:
        if op_mais_fraca and op_mais_fraca[2] < 85:
            slug_f, nome_f, taxa_f, erros_f, ns_f = op_mais_fraca
            dicas_por_op = {
                'soma': f"Em Soma ({taxa_f}% de domínio), some primeiro as dezenas e depois as unidades para evitar erros de transporte.",
                'subtracao': f"Em Subtração ({taxa_f}% de domínio), conte quanto falta do menor até a próxima dezena (estratégia dos degraus).",
                'multiplicacao': f"Em Multiplicação ({taxa_f}% de domínio), quebre números maiores em dezena + unidade: ex. 14×6 = (10×6)+(4×6).",
                'divisao': f"Em Divisão ({taxa_f}% de domínio), pense na multiplicação inversa: divisor × ? = dividendo.",
                'tabuada': f"Em Tabuada ({taxa_f}% de domínio), use os atalhos do 9 (×10 menos ele mesmo), do 5 (metade de ×10) e do 4 (dobro do dobro).",
            }
            dicas.append(dicas_por_op.get(slug_f, f"Reforce {nome_f} ({taxa_f}% de domínio) para equilibrar sua base."))
            cta_op = (slug_f, f"Reforçar {nome_f}")

        if pendentes_revisao > 0:
            dicas.append(f"Você tem {pendentes_revisao} questão(ões) marcada(s) em 'Não sei' aguardando revisão automática nas próximas partidas.")

        if tempo_medio_val > 4.0:
            dicas.append(f"Seu tempo médio é {tempo_medio_val:.1f}s. Pratique sessões curtas de 5 min no modo Velocidade para baixar de 3.0s.")
        elif precisao_pct >= 85 and denom_global >= 10:
            dicas.append(f"Excelente precisão ({precisao_pct}%)! Teste sua base na Maratona de Cálculo — Modo Intensivo.")
            if not cta_op:
                cta_op = ('sobrevivencia', 'Ir para Maratona de Cálculo')

        if not dicas:
            dicas.append("Continue praticando diariamente todas as 4 operações para consolidar o cálculo mental rápido.")

    return {
        'total_partidas': total_partidas,
        'total_acertos': total_acertos,
        'total_erros': total_erros,
        'total_nao_sei': total_nao_sei,
        'precisao_pct': precisao_pct,
        'tempo_medio': tempo_medio_str,
        'pendentes_revisao': pendentes_revisao,
        'dominadas_revisao': dominadas_revisao,
        'desempenho_ops': desempenho_ops,
        'dicas': dicas[:3],
        'cta_op': cta_op,
    }


def _nome_operacao(slug: str) -> str:
    nomes = {
        'soma': 'Soma',
        'subtracao': 'Subtração',
        'multiplicacao': 'Multiplicação',
        'divisao': 'Divisão',
        'sobrevivencia': 'Maratona de Cálculo',
        'tabuada': 'Mestre da Tabuada',
        'tabuada_inversa': 'Tabuada Inversa',
        'duelo': 'Duelo Mental',
    }
    return nomes.get(slug, slug.title())
