from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime

class UsuarioBase(BaseModel):
    nome: str = Field(..., min_length=3, max_length=100)
    tipo: str = Field(..., min_length=3, max_length=100)
    login: str = Field(..., min_length=3, max_length=100)
    senha: str = Field(..., min_length=6, max_length=100)
    email: Optional[EmailStr] = None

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