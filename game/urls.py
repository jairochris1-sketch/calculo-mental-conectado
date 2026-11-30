from django.urls import path
from django.views.generic import RedirectView
from . import views

urlpatterns = [
    # Painel Principal
    path('', views.home_view, name='home'),
    path('identificar/', views.identificar_view, name='identificar'),

    # Redirecionamentos de segurança para rotas antigas
    path('register/', RedirectView.as_view(url='/', permanent=False)),
    path('login/', RedirectView.as_view(url='/', permanent=False)),
    path('logout/', RedirectView.as_view(url='/', permanent=False)),

    # Jogo Individual
    path('jogar/<str:operacao>/', views.game_view, name='game'),
    path('jogar/<str:operacao>/<str:modo>/', views.game_view, name='game_modo'),
    path('resultado/<int:sessao_id>/', views.resultado_view, name='resultado'),

    # Multiplayer Local X1 e X3
    path('duelo/<str:modo_multi>/', views.multiplayer_view, name='multiplayer'),

    # APIs do Jogo (JSON)
    path('api/questao/<str:operacao>/', views.api_questao, name='api_questao'),
    path('api/responder/', views.api_responder, name='api_responder'),
    path('api/nao-sei/', views.api_nao_sei, name='api_nao_sei'),
    path('api/salvar-sessao/', views.api_salvar_sessao, name='api_salvar_sessao'),
    path('api/ranking/', views.api_ranking_view, name='api_ranking'),

    # Páginas de Engajamento
    path('ranking/', views.ranking_view, name='ranking'),
    path('perfil/', views.perfil_view, name='perfil'),
    path('perfil/zerar/', views.perfil_zerar_view, name='perfil_zerar'),
]
