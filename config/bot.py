"""Autenticação das rotas usadas pelo n8n: cabeçalho X-Bot-Key."""
import secrets

from fastapi import Header, HTTPException

from config.ambiente import BOT_API_KEY


def verificar_bot(x_bot_key: str = Header(default="")):
    if not BOT_API_KEY:
        raise HTTPException(status_code=503, detail="Integração com o bot desativada (BOT_API_KEY não definida)")
    if not secrets.compare_digest(x_bot_key.encode(), BOT_API_KEY.encode()):
        raise HTTPException(status_code=401, detail="Chave do bot inválida")
