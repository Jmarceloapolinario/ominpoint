from sqlalchemy import Column , Integer , String, Float,ForeignKey
from sqlalchemy.orm import relationship
from config.configBd import Base

class Cliente(Base):
    __tablename__ = "cliente"

    usuario_id = Column(Integer, ForeignKey("usuario.id"))

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    nome = Column("nome", String, nullable=True)
    endereco = Column("enderenco", String, nullable=True)
    telefone = Column("telefone", String, nullable=True)
    divida = Column("divida", Float, nullable=True)
    prazoDivida = Column("prazo_divida", String, nullable=True)

    usuario = relationship("Usuario", back_populates="cliente")
    