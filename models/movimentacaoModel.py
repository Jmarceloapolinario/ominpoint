from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from config.configBd import Base

class Movimentacao(Base):
    __tablename__ = "movimentacao"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    
    # ADICIONADO: As chaves estrangeiras para ligar com as outras tabelas
    estoque_id = Column(Integer, ForeignKey("estoque.id"))
    usuario_id = Column(Integer, ForeignKey("usuario.id"))
    
    tipo = Column("tipo", String, nullable=True)
    quantidade = Column("quantidade", Integer, nullable=True)
    dataHora = Column("data_hora", DateTime, nullable=True)
    observacao = Column("observacao", String, nullable=True)

    estoque = relationship("Estoque", back_populates="movimentacao")
    usuario = relationship("Usuario", back_populates="movimentacao")