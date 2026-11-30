"""Tarefas assíncronas gerenciadas pelo Django Q."""
from .models import PlayerProfile, RankingEntry


def sincronizar_xp_ranking(user_id: int) -> int:
    """Atualiza o xp_total nas entradas de ranking de um usuário."""
    profile = PlayerProfile.objects.filter(user_id=user_id).first()
    if not profile or not profile.show_in_ranking:
        return 0
    return RankingEntry.objects.filter(user_id=user_id).update(xp_total=profile.xp_total)
