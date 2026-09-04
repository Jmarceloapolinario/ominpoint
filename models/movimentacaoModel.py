from sqlalchemy import Column , Integer , String, DateTime
from sqlalchemy.orm import relationship
from config.configBd import Base

class Movimentacao(Base):
    __tablename__ = "movimentacao"

    id = Column("id",Integer, primary_key=True, autoincrement=True)
    tipo = Column("tipo", String, nullable=True)
    quantidade = Column("quantidade", Integer, nullable=True)
    dataHora = Column("data_hora", DateTime, nullable=True)
    observacao = Column("observacao", String, nullable=True)

    estoque = relationship("Estoque", back_populates="movimentacao")
    usuario = relationship("Usuario", back_populates="movimentacao")