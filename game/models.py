from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone


AVATARES_DISPONIVEIS = [
    {'id': 'av1', 'emoji': '🎧', 'img': '/static/img/avatars/av1.svg', 'nome': 'Estudante Gamer', 'bg': 'linear-gradient(135deg, #0c2f87, #1d4ed8)'},
    {'id': 'av2', 'emoji': '👩‍🎓', 'img': '/static/img/avatars/av2.svg', 'nome': 'Estudante Conectada', 'bg': 'linear-gradient(135deg, #1e3a8a, #3b82f6)'},
    {'id': 'av3', 'emoji': '🦸', 'img': '/static/img/avatars/av3.svg', 'nome': 'Super Concurseiro', 'bg': 'linear-gradient(135deg, #06236b, #0284c7)'},
    {'id': 'av4', 'emoji': '🛡️', 'img': '/static/img/avatars/av4.svg', 'nome': 'Estrategista', 'bg': 'linear-gradient(135deg, #091746, #1e40af)'},
    {'id': 'av5', 'emoji': '👓', 'img': '/static/img/avatars/av5.svg', 'nome': 'Analítico', 'bg': 'linear-gradient(135deg, #1e3a8a, #6366f1)'},
    {'id': 'av6', 'emoji': '🧢', 'img': '/static/img/avatars/av6.svg', 'nome': 'Focado', 'bg': 'linear-gradient(135deg, #0c2f87, #0ea5e9)'},
    {'id': 'av7', 'emoji': '👑', 'img': '/static/img/avatars/av7.svg', 'nome': 'Líder do Topo', 'bg': 'linear-gradient(135deg, #172554, #2563eb)'},
    {'id': 'av8', 'emoji': '⚡', 'img': '/static/img/avatars/av8.svg', 'nome': 'Velocidade', 'bg': 'linear-gradient(135deg, #06236b, #1d4ed8)'},
    {'id': 'av9', 'emoji': '🚀', 'img': '/static/img/avatars/av9.svg', 'nome': 'Futuro Aprovado', 'bg': 'linear-gradient(135deg, #1e1b4b, #4338ca)'},
    {'id': 'av10', 'emoji': '🏅', 'img': '/static/img/avatars/av10.svg', 'nome': 'Medalhista', 'bg': 'linear-gradient(135deg, #0b2266, #d97706)'},
]
AVATARES_MAP = {a['id']: a for a in AVATARES_DISPONIVEIS}


class PlayerProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    xp_total = models.IntegerField(default=0)
    show_in_ranking = models.BooleanField(default=True)
    avatar_initial = models.CharField(max_length=2, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    # Records por operação
    record_soma = models.IntegerField(default=0)
    record_subtracao = models.IntegerField(default=0)
    record_multiplicacao = models.IntegerField(default=0)
    record_divisao = models.IntegerField(default=0)
    record_sobrevivencia = models.IntegerField(default=0)

    # Identificação do visitante
    nome_exibicao = models.CharField(max_length=60, blank=True, default='')
    cidade = models.CharField(max_length=80, blank=True, default='')
    avatar_id = models.CharField(max_length=10, blank=True, default='')
    identificado = models.BooleanField(default=False)

    # Nível por operação (1-100)
    nivel_soma = models.IntegerField(default=1)
    nivel_subtracao = models.IntegerField(default=1)
    nivel_multiplicacao = models.IntegerField(default=1)
    nivel_divisao = models.IntegerField(default=1)

    def save(self, *args, **kwargs):
        if not self.avatar_initial and self.user:
            self.avatar_initial = self.user.username[:1].upper()
        super().save(*args, **kwargs)

    def get_avatar(self):
        if self.avatar_id and self.avatar_id in AVATARES_MAP:
            return AVATARES_MAP[self.avatar_id]
        return None

    def get_nivel(self, operacao):
        mapping = {
            'soma': self.nivel_soma,
            'subtracao': self.nivel_subtracao,
            'multiplicacao': self.nivel_multiplicacao,
            'divisao': self.nivel_divisao,
        }
        return mapping.get(operacao, 1)

    def set_nivel(self, operacao, valor):
        if operacao == 'soma':
            self.nivel_soma = min(100, valor)
        elif operacao == 'subtracao':
            self.nivel_subtracao = min(100, valor)
        elif operacao == 'multiplicacao':
            self.nivel_multiplicacao = min(100, valor)
        elif operacao == 'divisao':
            self.nivel_divisao = min(100, valor)

    def get_record(self, operacao):
        mapping = {
            'soma': self.record_soma,
            'subtracao': self.record_subtracao,
            'multiplicacao': self.record_multiplicacao,
            'divisao': self.record_divisao,
            'sobrevivencia': self.record_sobrevivencia,
        }
        return mapping.get(operacao, 0)

    def set_record(self, operacao, valor):
        if operacao == 'soma' and valor > self.record_soma:
            self.record_soma = valor
        elif operacao == 'subtracao' and valor > self.record_subtracao:
            self.record_subtracao = valor
        elif operacao == 'multiplicacao' and valor > self.record_multiplicacao:
            self.record_multiplicacao = valor
        elif operacao == 'divisao' and valor > self.record_divisao:
            self.record_divisao = valor
        elif operacao == 'sobrevivencia' and valor > self.record_sobrevivencia:
            self.record_sobrevivencia = valor

    def __str__(self):
        return f"{self.user.username} - {self.xp_total} XP"

    class Meta:
        verbose_name = "Perfil do Jogador"
        verbose_name_plural = "Perfis dos Jogadores"


class GameSession(models.Model):
    MODE_CHOICES = [
        ('tranquilo', 'Tranquilo'),
        ('velocidade', 'Velocidade'),
        ('brutal', 'Brutal'),
    ]
    OPERATION_CHOICES = [
        ('soma', 'Soma'),
        ('subtracao', 'Subtração'),
        ('multiplicacao', 'Multiplicação'),
        ('divisao', 'Divisão'),
        ('sobrevivencia', 'Sobrevivência'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sessions')
    operacao = models.CharField(max_length=20, choices=OPERATION_CHOICES)
    modo = models.CharField(max_length=20, choices=MODE_CHOICES, default='velocidade')
    xp_ganho = models.IntegerField(default=0)
    total_certas = models.IntegerField(default=0)
    total_erradas = models.IntegerField(default=0)
    sequencia_maxima = models.IntegerField(default=0)
    tempo_medio = models.FloatField(default=0.0)
    tempo_mais_rapido = models.FloatField(default=0.0)
    novo_recorde = models.BooleanField(default=False)
    questao_que_errou = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} | {self.operacao} | {self.total_certas} certas | {self.xp_ganho} XP"

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Sessão de Jogo"
        verbose_name_plural = "Sessões de Jogo"


class RankingEntry(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='ranking_entries')
    operacao = models.CharField(max_length=20)
    modo = models.CharField(max_length=20, default='velocidade')
    pontuacao = models.IntegerField(default=0)
    xp_total = models.IntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('user', 'operacao', 'modo')
        ordering = ['-pontuacao']
        verbose_name = "Entrada do Ranking"
        verbose_name_plural = "Entradas do Ranking"

    def __str__(self):
        return f"{self.user.username} | {self.operacao} | {self.pontuacao}"


class QuestaoAprendida(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='questoes_aprendidas')
    operacao = models.CharField(max_length=25)
    expressao = models.CharField(max_length=120)
    resposta = models.IntegerField()
    passos_json = models.TextField(blank=True, default='')
    vezes_nao_sei = models.IntegerField(default=1)
    revisada_com_acerto = models.BooleanField(default=False)
    ultima_vez = models.DateTimeField(auto_now=True)
    criada_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'operacao', 'expressao')
        ordering = ['-ultima_vez']
        verbose_name = "Questão Aprendida"
        verbose_name_plural = "Questões Aprendidas"

    def __str__(self):
        return f"{self.user.username} | {self.expressao} = {self.resposta}"


class DificuldadeOperacao(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='dificuldades_operacao')
    operacao = models.CharField(max_length=25)
    total_nao_sei = models.IntegerField(default=0)
    total_erros = models.IntegerField(default=0)
    total_acertos = models.IntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('user', 'operacao')
        verbose_name = "Dificuldade por Operação"
        verbose_name_plural = "Dificuldades por Operação"

    def __str__(self):
        return f"{self.user.username} | {self.operacao} (não sei: {self.total_nao_sei}, erros: {self.total_erros})"
