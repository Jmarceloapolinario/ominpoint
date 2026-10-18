from sqlalchemy import Column, Integer, String, DateTime, ForeignKey,Float
from sqlalchemy.orm import relationship
from config.configBd import Base

class Movimentacao(Base):
    __tablename__ = "movimentacao"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    

    usuario_id = Column(Integer, ForeignKey("usuario.id"))
    valor = Column("valor", Float,nullable=True)
    tipo = Column("tipo", String, nullable=True)
    dataHora = Column("data_hora", DateTime, nullable=True)

    observacao = Column("observacao", String, nullable=True)

    usuario = relationship("Usuario", back_populates="movimentacao")