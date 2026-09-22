from pydantic import BaseModel,  Field
from datetime import datetime

class EstoqueBase(BaseModel):
    lote: str = Field(..., min_length=3, max_length=100)
    quantidade: int
    produto: str = Field(..., min_length=3, max_length=100)
    preco: float
    codigoBarra: str = Field(..., min_length=3, max_length=100)
    validade: datetime
    

class EstoqueCreate(EstoqueBase):
    pass

class EstoqueResponse(EstoqueBase):
    id: int

    class Config:
        from_attributes = True

    
