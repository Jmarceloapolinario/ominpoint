from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from models import Caixa
from repositorys.baseRepository import BaseRepository

class CaixaRepository(BaseRepository):
    def __init__(self, db: Session,usuario_id: int):
        super().__init__(db, Caixa)
        self.usuario_id = usuario_id

    # get_all e get_by_id sobrescrevem os do BaseRepository, que não filtram por
    # empresa: sem isso, uma empresa listava, alterava e excluía caixas de outras.
    def get_all(self, skip = 0, limit = 100) -> List[Caixa]:
        return (
            self.db.query(Caixa)
            .filter(Caixa.usuario_id == self.usuario_id)
            .offset(skip)
            .limit(limit)
            .all()
        )

    def get_by_id(self, id: int) -> Optional[Caixa]:
        return (
            self.db.query(Caixa)
            .filter(Caixa.id == id, Caixa.usuario_id == self.usuario_id)
            .first()
        )

    def get_by_login(self, login:str) -> Optional[Caixa]:
        return self.db.query(Caixa).filter(Caixa.login == login).first() 

    def exists_by_login(self, login:str) -> bool:
        return self.db.query(Caixa).filter(Caixa.login == login).first() is not None

    
    def create_caixa(self, **kwargs) -> Optional[Caixa]:
        try:
            if self.exists_by_login(kwargs.get('login')):
                raise ValueError(f"Login '{kwargs.get('login')}' já está em uso")

            return self.create(**kwargs)
        except IntegrityError as e:
            self.db.rollback()
            raise ValueError(f"Erro ao criar Caixa: {str(e)}")
    def update_caixa(self, id:int , **kwargs ) -> Optional[Caixa]:
        try:
            instance = self.get_by_id(id)
            if not instance:
                return None
            novo_login = kwargs.get("login")
            if novo_login and novo_login != instance.login and self.exists_by_login(novo_login):
                raise ValueError(f"Login '{novo_login}' já está em uso")
            for key, value in kwargs.items():
                if hasattr(instance,key):
                    setattr(instance,key,value)
            self.db.commit()
            self.db.refresh(instance)
            return instance
        except SQLAlchemyError as e:
                    self.db.rollback()
                    raise e

    def delete_caixa(self, id:int) -> bool:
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
         
    
        


   
