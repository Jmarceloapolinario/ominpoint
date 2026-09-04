from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from datetime import datetime
from models import Movimentacao
from repositorys.baseRepository import BaseRepository


class MovimentacaoRepository(BaseRepository):
    def __init__(self, db: Session):
        super().__init__(db, Movimentacao)

    def get_by_tipo(self, tipo:str) -> Optional[Movimentacao]:
        return self.db.query(Movimentacao).filter(Movimentacao.tipo == tipo).first()

    def get_by_id(self, id:int) -> Optional[Movimentacao]:
            return self.db.query(Movimentacao).filter(Movimentacao.id == id).first()

    def exists_by_dataHora(self, dataHora: datetime) -> bool:
        return self.db.query(
            self.db.query(Movimentacao).filter(Movimentacao.dataHora == dataHora).exists()
        ).scalar()

      
    def create_movimentacao(self, **kwargs) -> Optional[Movimentacao]:
        try:
            if self.exists_by_dataHora(kwargs.get('dataHora')):
                raise ValueError(f"Data Hora '{kwargs.get('dataHora')}' já existe")

            return self.create(**kwargs)
        except IntegrityError as e:
            self.db.rollback()
            raise ValueError(f"Erro ao criar movimentacao: {str(e)}")
