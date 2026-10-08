from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class CaixaBase(BaseModel):
    nome: str = Field(..., min_length=3, max_length=100)
    login: str = Field(..., min_length=3, max_length=100)

class CaixaCreate(CaixaBase):
    senha: str = Field(..., min_length=6, max_length=100)

class CaixaLogin(BaseModel):
    login: str
    senha: str

class CaixaResponse(CaixaBase):
    id: int
    dataCriacao: Optional[datetime] = None
    usuario_id: int

    class Config:
        from_attributes = True