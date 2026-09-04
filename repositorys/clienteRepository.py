from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from models import Cliente
from repositorys.baseRepository import BaseRepository

class ClienteRepository(BaseRepository):
    def __init__(self, db: Session):
        super().__init__(db, Cliente)

    def get_by_nome(self, nome:str) -> Optional[Cliente]:
        return self.db.query(Cliente).filter(Cliente.nome == nome).first()

    def exists_by_nome(self, nome:str) -> bool:
        return self.db.query(Cliente).filter(Cliente.nome == nome).first() is not None

    
    def create_cliente(self, **kwargs) -> Optional[Cliente]:
        try:
            if self.exists_by_nome(kwargs.get('nome')):
                raise ValueError(f"Nome '{kwargs.get('nome')}' já está em uso")

            return self.create(**kwargs)
        except IntegrityError as e:
            self.db.rollback()
            raise ValueError(f"Erro ao criar cliente: {str(e)}")

    
        


   
