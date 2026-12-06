from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
import os
from pathlib import Path




# Caminho absoluto: o banco é sempre o ominpoint.db da raiz do projeto,
# não importa de qual pasta a API (ou o alembic) for iniciada.
RAIZ = Path(__file__).resolve().parent.parent
SQLALCHEMY_DATABASE_URL = f"sqlite:///{(RAIZ / 'ominpoint.db').as_posix()}"

# Engine do SQLAlchemy - SEM connect_args para PostgreSQL
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    pool_size=10,
    max_overflow=20,
    pool_pre_ping=True,
    echo=False
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

print("BANCO CONECTADO:", engine.url)