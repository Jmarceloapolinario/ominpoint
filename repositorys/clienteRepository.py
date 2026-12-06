from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from models import Cliente
from repositorys.baseRepository import BaseRepository

class ClienteRepository(BaseRepository):
    def __init__(self, db: Session, usuario_id:int):
        super().__init__(db, Cliente)
        self.usuario_id = usuario_id

    def get_all(self, skip = 0, limit = 100)-> List[Cliente]:
        return ( 
             self.db.query(self.model)
             .filter(self.model.usuario_id == self.usuario_id)
             .offset(skip)
             .limit(limit)
             .all())

    def get_by_id(self, id: int) -> Optional[Cliente]:
        # Sobrescreve o get_by_id do BaseRepository, que não filtra por empresa:
        # sem isso, alterar/excluir pelo id alcançava clientes de outras empresas.
        return (self.db.query(Cliente)
                    .filter(Cliente.id == id, Cliente.usuario_id == self.usuario_id)
                    .first())

    def get_by_nome(self, nome:str) -> Optional[Cliente]:
        return (self.db.query(Cliente)
                    .filter(Cliente.nome == nome, Cliente.usuario_id == self.usuario_id)
                    .first())

    def exists_by_nome(self, nome:str) -> bool:
        return (
              self.db.query(Cliente)
                         .filter(Cliente.nome == nome, Cliente.usuario_id == self.usuario_id)
                         .first() is not None
        )

    
    def create_cliente(self, **kwargs) -> Optional[Cliente]:
        kwargs["usuario_id"] = self.usuario_id
        try:
            if self.exists_by_nome(kwargs.get('nome')):
                raise ValueError(f"Nome '{kwargs.get('nome')}' já está em uso")

            return self.create(**kwargs)
        except IntegrityError as e:
            self.db.rollback()
            raise ValueError(f"Erro ao criar cliente: {str(e)}")
    def update_cliente(self, id:int , **kwargs ) -> Optional[Cliente]:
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
    def delete_cliente(self, id:int) -> bool:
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
             
    
        


   
