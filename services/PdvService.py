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

    def listar_produtos(self, skip: int = 0, limit: int = 1000):
        return self.estoque_repo.get_all(skip=skip, limit=limit)

    def realizar_venda(self, usuario_id: int, itens_venda: list[dict]):
        soma = 0

        if not itens_venda:
            raise ValueError("A venda precisa ter pelo menos um item.")

        try:
            # As baixas de estoque ficam pendentes na sessão e só são gravadas
            # junto com a movimentação, num único commit: se qualquer item
            # falhar, nenhuma quantidade é alterada.
            for item in itens_venda:
                codigoBarra = item.get('codigoBarra')
                qtd_vendida = item.get('quantidade')


                if qtd_vendida is None or qtd_vendida <= 0:
                    raise ValueError(f"Quantidade inválida para o codigoBarra {codigoBarra}.")


                estoque_atual = self.estoque_repo.get_by_barra(codigoBarra)
                if not estoque_atual:
                    raise ValueError(f"Produto não encontrado para o codigoBarra {codigoBarra}.")

                if estoque_atual.quantidade < qtd_vendida:
                    raise ValueError(f"Estoque insuficiente para o codigoBarra {codigoBarra}.")

                soma += (estoque_atual.preco * qtd_vendida)
                estoque_atual.quantidade -= qtd_vendida


            soma = round(soma, 2)
            movimentacao = self.movimentacao_repo.create(
                valor = soma,
                tipo="SAIDA_VENDA",
                dataHora=datetime.now(),
                usuario_id=usuario_id
            )

            return {
                "status": "sucesso",
                "mensagem": "Venda realizada com sucesso!",
                "venda_id": movimentacao.id,
                "total": soma,
            }

        except Exception as e:

            self.db.rollback()
            raise ValueError(f"Erro ao processar venda: {str(e)}")