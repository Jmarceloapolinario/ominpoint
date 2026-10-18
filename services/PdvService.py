from sqlalchemy.orm import Session
from datetime import datetime


from repositorys import (
    EstoqueRepository, 
    MovimentacaoRepository, 
)

class PdvService:
    def __init__(self, db: Session,usuario_id:int):
        self.db = db
        self.usuario_id = usuario_id
        self.estoque_repo = EstoqueRepository(db,usuario_id=usuario_id)
        self.movimentacao_repo = MovimentacaoRepository(db,usuario_id=usuario_id)

    def realizar_venda(self, usuario_id: int, itens_venda: list[dict]):
        soma = 0
       
        if not itens_venda:
            raise ValueError("A venda precisa ter pelo menos um item.")

        try:
           
            for item in itens_venda:
                codigoBarra = item.get('codigoBarra')
                qtd_vendida = item.get('quantidade')
                

                if qtd_vendida <= 0:
                    raise ValueError(f"Quantidade inválida para o codigoBarra {codigoBarra}.")

               
                estoque_atual = self.estoque_repo.get_by_barra(codigoBarra)
                if not estoque_atual:
                    raise ValueError(f"Produto não encontrado para o codigoBarra {codigoBarra}.")
               
                if not estoque_atual or estoque_atual.quantidade < qtd_vendida:
                    raise ValueError(f"Estoque insuficiente para o codigoBarra {codigoBarra}.")

                soma += (estoque_atual.preco * qtd_vendida)
                nova_quantidade = estoque_atual.quantidade - qtd_vendida
                self.estoque_repo.update_quantidade(codigoBarra, nova_quantidade)


            soma = int(soma * 100) / 100
            self.movimentacao_repo.create(
                valor = soma,
                tipo="SAIDA_VENDA",
                dataHora=datetime.now(),
                usuario_id=usuario_id
            )

        
            self.db.commit()
            return {"status": "sucesso", "mensagem": "Venda realizada com sucesso!"}

        except Exception as e:
           
            self.db.rollback()
            raise ValueError(f"Erro ao processar venda: {str(e)}")   