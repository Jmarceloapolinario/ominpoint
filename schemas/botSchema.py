from typing import List, Optional

from pydantic import BaseModel, Field


class IdentificarRequest(BaseModel):
    telefone: str = Field(..., min_length=8, max_length=40)
    autoconversa: bool = False


class ItemEncomenda(BaseModel):
    produto: str = Field(..., min_length=1, max_length=120, description="Nome ou código de barras do produto")
    quantidade: int = Field(..., gt=0, le=1000)


class NovaEncomendaRequest(BaseModel):
    loja_id: int
    telefone: str = Field(..., min_length=8, max_length=40)
    nome: Optional[str] = Field(None, max_length=100)
    itens: List[ItemEncomenda] = Field(..., min_length=1, max_length=50)
    retirada: Optional[str] = Field(None, max_length=120)
    observacao: Optional[str] = Field(None, max_length=300)
