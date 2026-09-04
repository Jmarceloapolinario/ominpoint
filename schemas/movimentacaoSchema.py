from pydantic import BaseModel, Field
from datetime import datetime

class MovimentacaoBase(BaseModel):
    tipo: str = Field(..., min_length=3, max_length=100)
    quantidade: int
    dataHora: datetime
    observacao: str = Field(..., min_length=3, max_length=100)

class MovimentacaoCreate(MovimentacaoBase):
    id_estoque: int
    id_usuario: int

class MovimentacaoResponse(MovimentacaoBase):
    id: int
    id_estoque: int
    id_usuario: int

    class Config:
        from_attributes = True

    
