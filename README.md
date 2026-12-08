# Omni Point PDV

Sistema de ponto de venda e controle de estoque: API em FastAPI + SQLite, com o
frontend (HTML, CSS e JS) servido pela própria API.

## Como rodar

Precisa de Python 3.10 ou mais novo (testado do 3.10 ao 3.14).

```bash
git clone git@github.com:Jmarceloapolinario/ominpoint.git
cd ominpoint
python -m venv .venv
```

Ative o ambiente virtual:

- Windows (PowerShell): `.venv\Scripts\Activate.ps1`
- Linux ou macOS: `source .venv/bin/activate`

Instale as dependências e suba a API:

```bash
pip install -r requirements.txt
uvicorn main:app --reload
```

Abra **http://localhost:8000** e entre com um dos logins abaixo. Não precisa
configurar mais nada: o banco (`ominpoint.db`) e o `.env` de desenvolvimento já
vêm no repositório.

## Logins de demonstração

Senha de todos: `senha123`

| Login        | Gestão (admin) | Caixa (PDV) |
|--------------|:--------------:|:-----------:|
| `joaovictor` | ✔              | ✔           |
| `mayara`     | ✔              | ✔           |
| `jmarcelo`   | ✔              | ✔           |

Na tela de login, escolha **Gestão** para administrar (dashboard, estoque,
clientes, usuários) ou **Caixa** para vender no PDV. Cada login tem a própria
loja, com produtos, clientes e um mês de vendas.

## Bot do WhatsApp e automações (opcional)

O servidor do projeto usa o n8n e o WAHA para atender clientes pelo WhatsApp
(catálogo, dívida, encomendas), mandar o resumo diário e os alertas de estoque
baixo para os donos e cobrar fiado. A API expõe para isso as rotas `/bot`,
protegidas por chave. Localmente nada disso é necessário: sem as variáveis
abaixo, as rotas `/bot` respondem 503 e o resto do sistema funciona igual.

| Variável (no `.env.local`) | Para quê |
|---|---|
| `BOT_API_KEY` | Chave que o n8n manda no cabeçalho `X-Bot-Key` |
| `N8N_WEBHOOK_EVENTOS` | Webhook do n8n que recebe estoque baixo, nova encomenda e cobrança |
| `BOT_LOJA_PADRAO` | Loja atendida enquanto ninguém fez login (padrão: `joaovictor`) |
| `BOT_ATENDER_DESCONHECIDOS` | `true` para o bot responder a números não cadastrados |
| `ESTOQUE_LIMITE_ALERTA` | A partir de quantas unidades o produto conta como estoque baixo (padrão: 5) |

A loja atendida pelo bot é a do último login feito no sistema (gestão ou
caixa). As regras da loja que o bot segue ficam em `config/regras_loja.md`.

Os workflows do n8n, o passo a passo para instalá-los e um roteiro de
demonstração estão em [`automacoes/`](automacoes/README.md). As encomendas
feitas pelo WhatsApp aparecem na tela **Encomendas**.

## Bom saber

- **Documentação da API:** http://localhost:8000/docs
- **`.env`:** está versionado de propósito, com uma chave que só serve para
  desenvolvimento. Para usar outra numa máquina (por exemplo, no servidor), crie
  um `.env.local` com `SECRET_KEY=...`: ele não vai para o Git e tem prioridade
  sobre o `.env`.
- **Banco:** as alterações feitas localmente ficam no `ominpoint.db`. Antes de um
  `git pull` que traga um banco novo, descarte as suas com
  `git checkout -- ominpoint.db`.
- **Gerar o banco de demonstração de novo:** num `ominpoint.db` vazio, rode
  `SENHA_DONOS='senha123' python scripts/popular_banco.py`.
