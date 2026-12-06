"""Comparação de telefones brasileiros entre o cadastro e o WhatsApp.

O WhatsApp identifica muitos números sem o 9 extra do celular (ex.: o
cadastro diz "(88) 99638-9349" e o WhatsApp manda "558896389349"). Por isso
a comparação usa só o DDD e os 8 últimos dígitos.
"""
import re
from typing import Optional


def chave_telefone(numero: Optional[str]) -> Optional[str]:
    digitos = re.sub(r"\D", "", numero or "")
    if digitos.startswith("55") and len(digitos) >= 12:
        digitos = digitos[2:]
    if len(digitos) < 10:
        return None
    return digitos[:2] + digitos[-8:]


def mesmo_telefone(a: Optional[str], b: Optional[str]) -> bool:
    chave = chave_telefone(a)
    return chave is not None and chave == chave_telefone(b)
