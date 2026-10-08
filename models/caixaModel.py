from sqlalchemy import Column, Integer, String, Date,ForeignKey
from sqlalchemy.orm import relationship 
from config.configBd import Base

class Caixa(Base):
    __tablename__ = "caixa"

    usuario_id = Column(Integer, ForeignKey("usuario.id"))

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    nome = Column("nome", String, nullable=True)
    login = Column("login", String, nullable=True)
    senha = Column("senha", String, nullable=True)
    dataCriacao = Column("data_criacao", Date, nullable=True)
    

    usuario = relationship("Usuario", back_populates="caixa")
    