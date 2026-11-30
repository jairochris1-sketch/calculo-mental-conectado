from django.contrib import admin
from .models import PlayerProfile, GameSession, RankingEntry


@admin.register(PlayerProfile)
class PlayerProfileAdmin(admin.ModelAdmin):
    list_display = ['user', 'xp_total', 'show_in_ranking', 'record_sobrevivencia']
    search_fields = ['user__username']


@admin.register(GameSession)
class GameSessionAdmin(admin.ModelAdmin):
    list_display = ['user', 'operacao', 'modo', 'total_certas', 'xp_ganho', 'novo_recorde', 'created_at']
    list_filter = ['operacao', 'modo', 'novo_recorde']
    search_fields = ['user__username']


@admin.register(RankingEntry)
class RankingEntryAdmin(admin.ModelAdmin):
    list_display = ['user', 'operacao', 'modo', 'pontuacao', 'xp_total']
    list_filter = ['operacao', 'modo']
    ordering = ['-pontuacao']
