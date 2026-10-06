from sqlalchemy import Column, Integer, String, Date, Float, ForeignKey
from sqlalchemy.orm import relationship
from config.configBd import Base

class Estoque(Base):
    __tablename__ = "estoque"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    produto = Column("produto", String, nullable=False)
    quantidade = Column("quantidade", Integer, nullable=False, default=0)
    preco = Column("preco", Float, nullable=False)
    codigoBarra = Column("codigo_barra", String, nullable=True)
    lote = Column("lote", String, nullable=True)
    validade = Column("validade", Date, nullable=True)
    usuario_id = Column(Integer, ForeignKey("usuario.id"))

    usuario = relationship("Usuario", back_populates="estoque")
    movimentacao = relationship("Movimentacao", back_populates="estoque")
   