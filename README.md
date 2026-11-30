# 🧮 Cálculo Mental — Conectado em Concursos

Sistema gamificado de cálculo mental de alta performance, desenhado com arquitetura desacoplada para integração direta (plug-and-play) em qualquer ecossistema Django.

---

## 🛠️ Tecnologias Utilizadas

### 1. Backend
- **Python 3.14+**
- **Django 6.1+**:
  - `ORM & Transactions`: Controle de integridade concorrente com `transaction.atomic()`.
  - `Django Template Engine (DTE)`: Renderização dinâmica dos layouts responsivos com herança limpa (`base.html`).
  - `Session Middleware`: Validação server-side dos cálculos sem expor respostas no HTML do cliente.
  - `JSON REST Endpoints`: Endpoints de latência ultrabaixa para consumo assíncrono via `fetch()`.

### 2. Frontend & UX/UI
- **HTML5 Semântico**: Estrutura otimizada e acessível.
- **CSS3 Moderno**:
  - Flexbox & CSS Grid com tipografia fluida via `clamp()`.
  - Animações aceleradas por GPU (`transform`, `opacity`, `filter`).
  - Identidade visual oficial: Azul Royal Institucional (`#1d4ed8`), Azul Profundo (`#0c1938`) e Amarelo Ouro (`#facc15`).
- **JavaScript ES6+ Vanilla (Zero Dependências)**:
  - Totalmente nativo, sem bibliotecas pesadas, garantindo inicialização instantânea.

### 3. Áudio e Multimídia
- **Web Audio API**: Sintetizador sonoro procedural nativo. Gera frequências senoidais, triangulares e dente-de-serra direto pelo hardware de áudio do navegador, garantindo reprodução instantânea com zero delay e sem requisições de arquivos `.mp3`/`.wav`.
- **Fullscreen API**: Alternância dinâmica para modo tela cheia com foco total e sem distrações.

---

## ⚙️ Funcionamento Técnico

```mermaid
graph TD
    A[Usuário Inicia o Treino] --> B[API /api/questao/ gera conta no engine.py]
    B --> C[Salva resposta correta na Django Session]
    C --> D[Cliente recebe apenas expressão e dica visual]
    D --> E[Usuário digita e confirma Enter / Touch]
    E --> F[API /api/responder/ valida tempo e resposta]
    F -->|Acertou| G[Web Audio: Acorde Maior + Animação Cérebro Haltere + Próximo Cálculo em 280ms]
    F -->|Errou| H[Web Audio: Tom Didático + Card 'Cérebro Falhou' + Macete Mental Explicativo]
    G --> I[Atualiza XP e Nível atômico no banco]
    H --> I
```

### 1. Geração Didática de Cálculos (`game/engine.py`)
- **Algoritmo Adaptativo (Nível 1 a 100):** À medida que o usuário acumula acertos, o algoritmo escala as faixas numéricas de decomposição.
- **Macetes e Raciocínio Mental Estruturado:**
  - **Soma:** Quebra por dezenas redondas e compensação de folga.
  - **Subtração:** Método dos degraus (cálculo de troco).
  - **Multiplicação:** Propriedade distributiva e FOIL (grade mental).
  - **Divisão:** Fixação pela operação inversa da tabuada.
  - **Mestre da Tabuada:** Algoritmos específicos para macetes dos múltiplos de 9 (multiplica por 10 e subtrai ele mesmo), 5 (metade de 10), 4 (dobro do dobro), 8 (dobro 3 vezes) e 11.
  - **Tabuada Inversa:** Problemas em formato de lacuna `A × [ ? ] = C` para memória de trabalho.

### 2. Fluxo Infinito & Gamificação Contínua (`static/js/game.js`)
- **Fluxo Contínuo Instantâneo:** Ao acertar, o cliente dispara o som e a animação do **Cérebro com Haltere (`+XP`)** e, após 280 milissegundos, já monta a próxima conta sem qualquer tela de bloqueio.
- **Parada Didática em Falhas:** Se o usuário errar ou o cronômetro esgotar, o sistema exibe o estado **"Cérebro Falhou"** com a explicação detalhada do raciocínio passo a passo.
- **Cálculo de XP por Tempo de Reflexo:**
  - $\le 1.8\text{ s}$ (Rápido): **+35 XP**
  - $\le 3.0\text{ s}$ (Ágil): **+30 XP**
  - $> 3.0\text{ s}$ (No Tempo): **+20 XP**

### 3. Multiplayer Local X1 e X3 (`static/js/multiplayer.js`)
- **Sistema de Buzzer (Gatilho Concorrente):**
  - Jogador 1: Tecla `A` ou toque no buzzer virtual P1.
  - Jogador 2: Tecla `L` ou toque no buzzer virtual P2.
  - Jogador 3: Tecla `5` (NumPad) ou toque no buzzer virtual P3.
- O primeiro jogador a bater o gatilho bloqueia temporariamente os outros, assume o foco do input e confirma sua resposta.

### 4. Ranking Semanal & Métricas Pessoais (`templates/game/ranking.html`)
- Layout visual com destaque especial para o competidor atual (**"Você"**).
- Métricas em 3 blocos: **Seu recorde**, **Melhor tempo** e **Dias seguidos**.
- Barra de progressão de nível da semana (`Nível XX · XP / Meta`).

---

## 🔌 Integração no Projeto Principal

O aplicativo `game` foi desenhado sem acoplamento a telas de login locais. Para integrá-lo:

1. Adicione `'game'` em `INSTALLED_APPS` do seu projeto Django:
   ```python
   INSTALLED_APPS = [
       ...,
       'game',
   ]
   ```
2. Inclua as rotas no `urls.py` principal:
   ```python
   urlpatterns = [
       ...,
       path('calculo-mental/', include('game.urls')),
   ]
   ```
3. Execute as migrações:
   ```bash
   python manage.py migrate
   ```
O sistema reconhece automaticamente o usuário autenticado da plataforma via `request.user`!
