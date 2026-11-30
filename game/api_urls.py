from django.urls import path
from . import api_views

urlpatterns = [
    path('bootstrap/', api_views.bootstrap_api, name='api_v1_bootstrap'),
    path('identificar/', api_views.identificar_api, name='api_v1_identificar'),
    path('questao/<str:operacao>/', api_views.questao_api, name='api_v1_questao'),
    path('responder/', api_views.responder_api, name='api_v1_responder'),
    path('nao-sei/', api_views.nao_sei_api, name='api_v1_nao_sei'),
    path('salvar-sessao/', api_views.salvar_sessao_api, name='api_v1_salvar_sessao'),
    path('resultado/<int:sessao_id>/', api_views.resultado_api, name='api_v1_resultado'),
    path('ranking/', api_views.ranking_api, name='api_v1_ranking'),
    path('perfil/', api_views.perfil_api, name='api_v1_perfil'),
    path('perfil/zerar/', api_views.perfil_zerar_api, name='api_v1_perfil_zerar'),
]
