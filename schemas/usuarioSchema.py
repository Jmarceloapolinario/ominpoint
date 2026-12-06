from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import Optional
from datetime import datetime

class UsuarioBase(BaseModel):
    nome: str = Field(..., min_length=3, max_length=100)
    tipo: str = Field(..., min_length=3, max_length=100)
    login: str = Field(..., min_length=3, max_length=100)
    email: Optional[EmailStr] = None
    # WhatsApp do dono (com DDD): o bot o reconhece e manda os avisos da loja.
    telefone: Optional[str] = Field(None, max_length=20)

    @field_validator("telefone")
    @classmethod
    def validar_telefone(cls, valor):
        from config.telefone import chave_telefone
        valor = (valor or "").strip()
        if not valor:
            return None
        if not chave_telefone(valor):
            raise ValueError("informe o WhatsApp com DDD, ex.: (88) 99999-9999")
        return valor

class UsuarioCreate(UsuarioBase):
    senha: str = Field(..., min_length=6, max_length=100)

class UsuarioLogin(BaseModel):
    login: str
    senha: str

class UsuarioResponse(UsuarioBase):
    id: int
    dataCriacao: Optional[datetime] = None

    class Config:
        from_attributes = True