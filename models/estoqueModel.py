from sqlalchemy import Column , Integer , String, Date, Float
from config.configBd import Base

class Estoque(Base):
    __tablename__ = "estoque"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    lote = Column("lote", Integer, nullable=True)
    quantidade = Column("quantidade", Integer, nullable=True)
    produto = Column("produto", String, nullable=True)
    preco = Column("preco", Float, nullable=True)
    codigoBarra = Column("codigo_barra", String, nullable=True)
    validade = Column("validade",Date,nullable=True)
    