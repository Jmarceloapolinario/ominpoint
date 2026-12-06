"""
Variáveis de ambiente da aplicação.

Ordem de prioridade (a primeira que definir a variável vence):
  1. o ambiente do sistema (ex.: variável passada ao container);
  2. .env.local na raiz: não versionado, para valores próprios de uma máquina
     (o servidor guarda aqui a chave real);
  3. .env na raiz: versionado, com valores de desenvolvimento, para o projeto
     rodar logo depois do git clone.
"""
import os
from pathlib import Path

from dotenv import load_dotenv

RAIZ = Path(__file__).resolve().parent.parent

load_dotenv(RAIZ / ".env.local")
load_dotenv(RAIZ / ".env")

SECRET_KEY = os.getenv("SECRET_KEY")

if not SECRET_KEY:
    raise RuntimeError(
        "SECRET_KEY não definida. Crie o arquivo .env na raiz do projeto "
        "com a linha SECRET_KEY=um-texto-qualquer."
    )


def _inteiro(nome: str, padrao: int) -> int:
    try:
        return int(os.getenv(nome, padrao))
    except ValueError:
        return padrao


# --- Integração com o n8n / bot do WhatsApp (opcional) ---
# Sem BOT_API_KEY, as rotas /bot respondem 503 (integração desligada).
BOT_API_KEY = os.getenv("BOT_API_KEY") or None
# Endereço do webhook do n8n que recebe os eventos da API
# (estoque baixo, nova encomenda, cobrança). Sem ele, nada é avisado.
N8N_WEBHOOK_EVENTOS = os.getenv("N8N_WEBHOOK_EVENTOS") or None
# Loja atendida pelo bot quando ninguém fez login ainda.
BOT_LOJA_PADRAO = os.getenv("BOT_LOJA_PADRAO", "joaovictor")
# O bot roda num WhatsApp pessoal: por padrão só responde a números cadastrados.
BOT_ATENDER_DESCONHECIDOS = os.getenv("BOT_ATENDER_DESCONHECIDOS", "").lower() in ("1", "true", "sim")
# Quantidade a partir da qual um produto conta como "estoque baixo".
ESTOQUE_LIMITE_ALERTA = _inteiro("ESTOQUE_LIMITE_ALERTA", 5)
