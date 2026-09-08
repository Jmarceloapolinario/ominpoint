from sqlalchemy import Column, Integer, String, Date, Float
from sqlalchemy.orm import relationship # ADICIONADO: Importação do relationship
from config.configBd import Base

class Estoque(Base):
    __tablename__ = "estoque"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    lote = Column("lote", String, nullable=True)
    quantidade = Column("quantidade", Integer, nullable=True)
    produto = Column("produto", String, nullable=True)
    preco = Column("preco", Float, nullable=True)
    codigoBarra = Column("codigo_barra", String, nullable=True)
    validade = Column("validade", Date, nullable=True)
    
    # ADICIONADO: A rua de mão dupla para ligar com a Movimentacao
    movimentacao = relationship("Movimentacao", back_populates="estoque")