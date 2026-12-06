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
