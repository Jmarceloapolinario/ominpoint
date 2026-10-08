from pydantic import BaseModel
from typing import List

class ItemVendaSchema(BaseModel):
    codigoBarra: str
    quantidade: int

class VendaRequestSchema(BaseModel):
    itens: List[ItemVendaSchema]