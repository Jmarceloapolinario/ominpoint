from pydantic import BaseModel
from typing import List

class ItemVendaSchema(BaseModel):
    lote: str
    quantidade: int

class VendaRequestSchema(BaseModel):
    itens: List[ItemVendaSchema]