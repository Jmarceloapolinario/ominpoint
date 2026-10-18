from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError,SQLAlchemyError
from datetime import datetime
from models import Movimentacao
from repositorys.baseRepository import BaseRepository


class MovimentacaoRepository(BaseRepository):
    def __init__(self, db: Session ,usuario_id: int ):
        super().__init__(db, Movimentacao)
        self.usuario_id = usuario_id

    def get_all(self, skip = 0, limit = 100)->List[Movimentacao]:
        return (
             self.db.query(self.model)
                         .filter(self.model.usuario_id == self.usuario_id)
                         .offset(skip)
                         .limit(limit)
                         .all()
        )

    def get_by_tipo(self, tipo:str) -> List[Movimentacao]:
        return (
             self.db.query(Movimentacao)
             .filter(Movimentacao.tipo == tipo, Movimentacao.usuario_id == self.usuario_id)
             .first()
        )

    def get_by_id(self, id:int) -> Optional[Movimentacao]:
            return (
                  self.db.query(Movimentacao)
                  .filter(Movimentacao.id == id, Movimentacao.usuario_id == self.usuario_id)
                  .first()
            )

    def exists_by_dataHora(self, dataHora: datetime) -> bool:
        return self.db.query(
            self.db.query(Movimentacao).filter(Movimentacao.dataHora == dataHora, Movimentacao.usuario_id == self.usuario_id).exists()
        ).scalar()

        
    def create_movimentacao(self, **kwargs) -> Optional[Movimentacao]:
        kwargs["usuario_id"] = self.usuario_id
        try:
            if self.exists_by_dataHora(kwargs.get('dataHora')):
                raise ValueError(f"Data Hora '{kwargs.get('dataHora')}' já existe")

            return self.create(**kwargs)
        except IntegrityError as e:
            self.db.rollback()
            raise ValueError(f"Erro ao criar movimentacao: {str(e)}")
        
    def update_movimentacao(self, id:int , **kwargs ) -> Optional[Movimentacao]:
            try:
                instance = self.get_by_id(id)
                if not instance:
                    return None
                for key, value in kwargs.items():
                    if hasattr(instance,key):
                        setattr(instance,key,value)
                self.db.commit()
                self.db.refresh(instance)
                return instance
            except SQLAlchemyError as e:
                        self.db.rollback()
                        raise e
    
    def delete_movimentacao(self, id:int) -> bool:
        try:
                instance = self.get_by_id(id)
                if not instance:
                    return False
                self.db.delete(instance)
                self.db.commit()
                return True
        except SQLAlchemyError as e:
                    self.db.rollback()
                    raise e
        
