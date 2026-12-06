from datetime import timedelta
from sqlalchemy import func
from sqlalchemy.orm import Session

from config.horario import agora
from models import Cliente, Estoque, Movimentacao

TIPO_VENDA = "SAIDA_VENDA"


class DashboardService:
    """Resumo da empresa logada: vendas, estoque e clientes."""

    def __init__(self, db: Session, usuario_id: int):
        self.db = db
        self.usuario_id = usuario_id

    def resumo(self, limite_vendas: int = 8, limite_estoque: int = 5) -> dict:
        inicio_hoje = agora().replace(hour=0, minute=0, second=0, microsecond=0)
        inicio_amanha = inicio_hoje + timedelta(days=1)

        vendas = self.db.query(Movimentacao).filter(
            Movimentacao.usuario_id == self.usuario_id,
            Movimentacao.tipo == TIPO_VENDA,
        )

        qtd_hoje, total_hoje = (
            vendas.filter(
                Movimentacao.dataHora >= inicio_hoje,
                Movimentacao.dataHora < inicio_amanha,
            )
            .with_entities(func.count(Movimentacao.id), func.coalesce(func.sum(Movimentacao.valor), 0))
            .one()
        )

        ultimas_vendas = (
            vendas.order_by(Movimentacao.dataHora.desc(), Movimentacao.id.desc())
            .limit(limite_vendas)
            .all()
        )

        produtos = self.db.query(Estoque).filter(Estoque.usuario_id == self.usuario_id)

        cadastrados, unidades, valor_estoque = produtos.with_entities(
            func.count(Estoque.id),
            func.coalesce(func.sum(Estoque.quantidade), 0),
            func.coalesce(func.sum(Estoque.quantidade * Estoque.preco), 0),
        ).one()

        sem_estoque = produtos.filter(Estoque.quantidade <= 0).count()

        menor_estoque = (
            produtos.order_by(Estoque.quantidade.asc(), Estoque.produto.asc())
            .limit(limite_estoque)
            .all()
        )

        clientes = self.db.query(Cliente).filter(Cliente.usuario_id == self.usuario_id)

        clientes_cadastrados, fiado_total = clientes.with_entities(
            func.count(Cliente.id),
            func.coalesce(func.sum(Cliente.divida), 0),
        ).one()

        com_divida = clientes.filter(Cliente.divida > 0).count()

        return {
            "hoje": inicio_hoje.date().isoformat(),
            "vendas": {
                "hoje_quantidade": qtd_hoje,
                "hoje_total": round(float(total_hoje), 2),
                "total_registradas": vendas.count(),
                "ultimas": [
                    {"id": v.id, "valor": round(float(v.valor or 0), 2), "dataHora": v.dataHora}
                    for v in ultimas_vendas
                ],
            },
            "produtos": {
                "cadastrados": cadastrados,
                "unidades": int(unidades),
                "sem_estoque": sem_estoque,
                "valor_estoque": round(float(valor_estoque), 2),
                "menor_estoque": [
                    {"produto": p.produto, "codigoBarra": p.codigoBarra, "quantidade": p.quantidade}
                    for p in menor_estoque
                ],
            },
            "clientes": {
                "cadastrados": clientes_cadastrados,
                "com_divida": com_divida,
                "fiado_total": round(float(fiado_total), 2),
            },
        }
