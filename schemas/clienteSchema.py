from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class ClienteBase(BaseModel):
    nome: str = Field(..., min_length=3, max_length=100)
    endereco: str = Field(..., min_length=3, max_length=100)
    telefone: str = Field(..., min_length=8, max_length=20)
    divida: float 
    prazoDivida: str = Field(..., min_length=3, max_length=100)

class ClienteCreate(ClienteBase):
    pass

class ClienteResponse(ClienteBase):
    id: int
    dataCriacao: Optional[datetime] = None

    class Config:
        from_attributes = True

    
