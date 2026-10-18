from sqlalchemy import Column, Integer, String, Date
from sqlalchemy.orm import relationship # ADICIONADO: Importação do relationship
from config.configBd import Base

class Usuario(Base):
    __tablename__ = "usuario"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    nome = Column("nome", String, nullable=True)
    tipo = Column("tipo", String, nullable=True)
    email = Column("email", String, nullable=True)
    login = Column("login", String, nullable=True)
    senha = Column("senha", String, nullable=True)
    dataCriacao = Column("data_criacao", Date, nullable=True)
    

    estoque = relationship("Estoque", back_populates="usuario")
    movimentacao = relationship("Movimentacao", back_populates="usuario")
    caixa = relationship("Caixa", back_populates="usuario")
    cliente = relationship("Cliente", back_populates="usuario")