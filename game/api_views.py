"""API REST (Django REST Framework) para consumo pelo frontend Next.js."""
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.views.decorators.cache import never_cache
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django_q.tasks import async_task

from .models import (
    AVATARES_DISPONIVEIS,
    AVATARES_MAP,
    DificuldadeOperacao,
    GameSession,
    PlayerProfile,
    QuestaoAprendida,
    RankingEntry,
)
from .views import (
    _diagnostico_base_matematica,
    _get_current_or_guest_user,
    _get_or_create_profile,
    _montar_dados_ranking,
    _nome_operacao,
    api_nao_sei as _legacy_api_nao_sei,
    api_questao as _legacy_api_questao,
    api_responder as _legacy_api_responder,
)


def _serialize_profile(user, profile: PlayerProfile) -> dict:
    if profile.nome_exibicao:
        display_name = profile.nome_exibicao
    elif user.username.startswith('visitante_') or user.username == 'Conectado':
        display_name = 'Concurseiro'
    else:
        display_name = user.username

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

    return {
        'username': user.username,
        'display_name': display_name,
        'nome_exibicao': profile.nome_exibicao,
        'cidade': profile.cidade,
        'avatar_id': profile.avatar_id,
        'avatar': profile.get_avatar(),
        'avatar_initial': profile.avatar_initial or display_name[:1].upper(),
        'xp_total': profile.xp_total,
        'show_in_ranking': profile.show_in_ranking,
        'identificado': profile.identificado,
        'created_at': profile.created_at.strftime('%d/%m/%Y') if profile.created_at else '',
        'nivel_nome': nivel_nome,
        'proximo_nivel': proximo_nivel,
        'meta_xp': meta_xp,
        'progresso_pct': progresso_pct,
        'records': {
            'soma': profile.record_soma,
            'subtracao': profile.record_subtracao,
            'multiplicacao': profile.record_multiplicacao,
            'divisao': profile.record_divisao,
            'sobrevivencia': profile.record_sobrevivencia,
        },
        'niveis': {
            'soma': profile.nivel_soma,
            'subtracao': profile.nivel_subtracao,
            'multiplicacao': profile.nivel_multiplicacao,
            'divisao': profile.nivel_divisao,
        },
    }


@api_view(['GET'])
@never_cache
def bootstrap_api(request):
    user = _get_current_or_guest_user(request)
    profile = _get_or_create_profile(user)

    operacoes = [
        {
            'slug': 'soma', 'nome': 'Soma', 'icone': '➕',
            'descricao': 'Do 3+7 às somas de 3 dígitos em cadeia',
            'nivel': profile.nivel_soma, 'record': profile.record_soma, 'cor': 'azul',
        },
        {
            'slug': 'subtracao', 'nome': 'Subtração', 'icone': '➖',
            'descricao': 'Do 9−4 ao cálculo de troco encadeado',
            'nivel': profile.nivel_subtracao, 'record': profile.record_subtracao, 'cor': 'vermelho',
        },
        {
            'slug': 'multiplicacao', 'nome': 'Multiplicação', 'icone': '✖️',
            'descricao': 'Multiplicação rápida e quebra distributiva',
            'nivel': profile.nivel_multiplicacao, 'record': profile.record_multiplicacao, 'cor': 'verde',
        },
        {
            'slug': 'divisao', 'nome': 'Divisão', 'icone': '➗',
            'descricao': 'Sempre exata, do reflexo à decomposição posicional',
            'nivel': profile.nivel_divisao, 'record': profile.record_divisao, 'cor': 'roxo',
        },
        {
            'slug': 'sobrevivencia', 'nome': 'Maratona de Cálculo', 'icone': '🎯',
            'descricao': 'Treine seu raciocínio, ganhe velocidade e desenvolva sua agilidade matemática.',
            'nivel': None, 'record': profile.record_sobrevivencia, 'cor': 'dourado',
        },
    ]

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

    from django.utils import timezone
    import datetime

    dias_estudo = GameSession.objects.filter(user=user).dates('created_at', 'day').count()
    melhor_sessao = GameSession.objects.filter(user=user, tempo_mais_rapido__gt=0).order_by('tempo_mais_rapido').first()
    melhor_tempo = f'{melhor_sessao.tempo_mais_rapido:.1f}s' if melhor_sessao else '—'

    # Melhor sequência global
    melhor_seq_qs = GameSession.objects.filter(user=user).order_by('-sequencia_maxima').first()
    melhor_sequencia = melhor_seq_qs.sequencia_maxima if melhor_seq_qs else 0

    # Sessões feitas hoje
    hoje = timezone.now().date()
    sessoes_hoje = GameSession.objects.filter(user=user, created_at__date=hoje).count()

    # Total de partidas/acertos para o hero
    from django.db.models import Sum as _Sum
    agg = GameSession.objects.filter(user=user).aggregate(
        total_certas=_Sum('total_certas'),
        total_erradas=_Sum('total_erradas'),
    )
    total_acertos_hero = agg['total_certas'] or 0
    total_erros_hero = agg['total_erradas'] or 0

    diagnostico = _diagnostico_base_matematica(user)

    return Response({
        'profile': _serialize_profile(user, profile),
        'operacoes': operacoes,
        'modos_tabuada': modos_tabuada,
        'modos_multiplayer': modos_multiplayer,
        'dias_estudo': dias_estudo,
        'melhor_tempo': melhor_tempo,
        'melhor_sequencia': melhor_sequencia,
        'sessoes_hoje': sessoes_hoje,
        'total_acertos': total_acertos_hero,
        'total_erros': total_erros_hero,
        'precisa_identificar': not profile.identificado,
        'avatares': AVATARES_DISPONIVEIS,
        'diagnostico': diagnostico,
    })


@api_view(['POST'])
def identificar_api(request):
    user = _get_current_or_guest_user(request)
    profile = _get_or_create_profile(user)
    nome = str(request.data.get('nome', '')).strip()[:60]
    cidade = str(request.data.get('cidade', '')).strip()[:80]
    avatar_id = str(request.data.get('avatar_id', '')).strip()[:10]
    if avatar_id not in AVATARES_MAP:
        avatar_id = ''

    if nome:
        privado = bool(request.data.get('perfil_privado', False))
        profile.nome_exibicao = nome
        profile.cidade = cidade
        profile.avatar_id = avatar_id
        profile.avatar_initial = nome[:1].upper()
        profile.show_in_ranking = not privado
        profile.identificado = True
        profile.save()
        if privado:
            RankingEntry.objects.filter(user=user).delete()

    return Response({'ok': True, 'profile': _serialize_profile(user, profile)})


@api_view(['GET'])
@never_cache
def questao_api(request, operacao):
    return _legacy_api_questao(request._request, operacao)


@api_view(['POST'])
def responder_api(request):
    return _legacy_api_responder(request._request)


@api_view(['POST'])
def nao_sei_api(request):
    return _legacy_api_nao_sei(request._request)


@api_view(['POST'])
def salvar_sessao_api(request):
    data = request.data
    operacao = data.get('operacao', 'soma')
    modo = data.get('modo', 'velocidade')
    total_certas = int(data.get('total_certas', 0))
    total_erradas = int(data.get('total_erradas', 0))
    xp_ganho = int(data.get('xp_ganho', 0))
    sequencia_max = int(data.get('sequencia_maxima', 0))
    tempo_medio = float(data.get('tempo_medio', 0))
    tempo_mais_rapido = float(data.get('tempo_mais_rapido', 0))
    questao_errou = str(data.get('questao_que_errou', ''))[:200]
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
            try:
                async_task('game.tasks.sincronizar_xp_ranking', user.id)
            except Exception:
                pass

    return Response({
        'ok': True,
        'novo_recorde': novo_recorde,
        'recorde': profile.get_record(operacao),
        'xp_total': profile.xp_total,
        'nivel_novo': nivel_novo,
        'sessao_id': sessao.id,
    })


@api_view(['GET'])
def resultado_api(request, sessao_id):
    user = _get_current_or_guest_user(request)
    sessao = get_object_or_404(GameSession, id=sessao_id, user=user)
    return Response({
        'id': sessao.id,
        'operacao': sessao.operacao,
        'operacao_nome': _nome_operacao(sessao.operacao),
        'modo': sessao.modo,
        'xp_ganho': sessao.xp_ganho,
        'total_certas': sessao.total_certas,
        'total_erradas': sessao.total_erradas,
        'sequencia_maxima': sessao.sequencia_maxima,
        'tempo_medio': sessao.tempo_medio,
        'tempo_mais_rapido': sessao.tempo_mais_rapido,
        'novo_recorde': sessao.novo_recorde,
        'questao_que_errou': sessao.questao_que_errou,
        'created_at': sessao.created_at.strftime('%d/%m/%Y %H:%M'),
    })


@api_view(['GET'])
@never_cache
def ranking_api(request):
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

    return Response({
        'ok': True,
        'operacao_ativa': ctx['operacao_ativa'],
        'modo_ativo': ctx['modo_ativo'],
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


@api_view(['GET', 'PATCH', 'POST'])
@never_cache
def perfil_api(request):
    user = _get_current_or_guest_user(request)
    profile = _get_or_create_profile(user)

    if request.method in ('PATCH', 'POST'):
        data = request.data
        if 'show_in_ranking' in data:
            profile.show_in_ranking = bool(data.get('show_in_ranking'))

        avatar_id = str(data.get('avatar_id', '')).strip()[:10]
        if avatar_id == 'none':
            profile.avatar_id = ''
        elif avatar_id in AVATARES_MAP:
            profile.avatar_id = avatar_id

        if 'nome_exibicao' in data:
            nome = str(data.get('nome_exibicao', '')).strip()[:60]
            if nome:
                profile.nome_exibicao = nome
                profile.avatar_initial = nome[:1].upper()
                profile.identificado = True

        if 'cidade' in data:
            profile.cidade = str(data.get('cidade', '')).strip()[:80]

        profile.save()
        if not profile.show_in_ranking:
            RankingEntry.objects.filter(user=user).delete()

    sessoes = [
        {
            'id': s.id,
            'operacao': s.operacao,
            'operacao_nome': _nome_operacao(s.operacao),
            'modo': s.modo,
            'total_certas': s.total_certas,
            'xp_ganho': s.xp_ganho,
            'novo_recorde': s.novo_recorde,
            'created_at': s.created_at.strftime('%d/%m %H:%M'),
        }
        for s in GameSession.objects.filter(user=user).order_by('-created_at')[:10]
    ]

    return Response({
        'ok': True,
        'profile': _serialize_profile(user, profile),
        'avatares': AVATARES_DISPONIVEIS,
        'sessoes': sessoes,
    })


@api_view(['POST'])
def perfil_zerar_api(request):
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

    return Response({'ok': True, 'profile': _serialize_profile(user, profile)}, status=status.HTTP_200_OK)
