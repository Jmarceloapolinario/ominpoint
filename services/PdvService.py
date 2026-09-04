from sqlalchemy.orm import Session
from datetime import datetime
from schemas import estoqueSchema
# Importando seus repositórios
from repositorys import (
    EstoqueRepository, 
    MovimentacaoRepository, 
    ClienteRepository
)

class PdvService:
    def __init__(self, db: Session):
        self.db = db
        self.estoque_repo = EstoqueRepository(db)
        self.movimentacao_repo = MovimentacaoRepository(db)
        self.cliente_repo = ClienteRepository(db)

    def realizar_venda(self, usuario_id: int, itens_venda: list[dict]):
       
        if not itens_venda:
            raise ValueError("A venda precisa ter pelo menos um item.")

        try:
           
            for item in itens_venda:
                lote = item.get('lote')
                qtd_vendida = item.get('quantidade')

                if qtd_vendida <= 0:
                    raise ValueError(f"Quantidade inválida para o lote {lote}.")

                # 1. Verifica o estoque atual
                estoque_atual = self.estoque_repo.get_by_lote(lote)
                if not estoque_atual or estoque_atual.quantidade < qtd_vendida:
                    raise ValueError(f"Estoque insuficiente para o lote {lote}.")

                # 2. Dá baixa no estoque (diminui a quantidade)
                nova_quantidade = estoque_atual.quantidade - qtd_vendida
                self.estoque_repo.update_quantidade(lote, nova_quantidade)

                # 3. Registra a movimentação de saída
                self.movimentacao_repo.create(
                    lote=lote,
                    tipo="SAIDA_VENDA",
                    quantidade=qtd_vendida,
                    dataHora=datetime.now(),
                    usuario_id=usuario_id
                )

            # Se passar por todos os itens sem dar erro, confirma (commit) tudo de uma vez!
            self.db.commit()
            return {"status": "sucesso", "mensagem": "Venda realizada com sucesso!"}

        except Exception as e:
            # Se der erro em qualquer item, cancela tudo (rollback) para não dar baixa pela metade
            self.db.rollback()
            raise ValueError(f"Erro ao processar venda: {str(e)}")

    def verificar_estoque(self, skip: int = 0, limit: int = 100):
        return self.estoque_repo.get_all(skip=skip,limit=limit)

    def criar_produto(self, estoque: estoqueSchema, usuario_id: int):
        try:
            novo_estoque = self.estoque_repo.create_Estoque(
                lote=estoque.lote,
                quantidade=estoque.quantidade,
                produto=estoque.produto,
                preco=estoque.preco,
                codigoBarra=estoque.codigoBarra,
                validade=estoque.validade
            )
            if estoque.quantidade > 0:
                self.movimentacao_repo.create(
                    lote=estoque.lote,
                    tipo="ENTRADA_INICIAL",
                    quantidade=estoque.quantidade,
                    dataHora=datetime.now(),
                    usuario_id=usuario_id
                )

            self.db.commit()
            return novo_estoque
        except Exception as e:
            self.db.rollback()
            raise ValueError(f"Erro ao criar produto: {str(e)}")

    

        

    

