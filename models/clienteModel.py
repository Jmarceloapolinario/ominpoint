from sqlalchemy import Column , Integer , String, Float
from config.configBd import Base

class Cliente(Base):
    __tablename__ = "cliente"

    id = Column("id", Integer, primary_key=True, autoincrement=True)
    nome = Column("nome", Integer, nullable=True)
    endereco = Column("enderenco", String, nullable=True)
    divida = Column("divida", Float, nullable=True)
    prazoDivida = Column("prazo_divida", String, nullable=True)
    