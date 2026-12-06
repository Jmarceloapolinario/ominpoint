"""Regras do bot do WhatsApp (usadas pelo n8n através das rotas /bot).

Quem é quem:
  - dono: número cadastrado no WhatsApp de um usuário admin/empresa. Fala
    sobre a própria loja (vendas, estoque, encomendas, fiado);
  - cliente: número cadastrado em Clientes da loja atendida;
  - visitante: qualquer outro número. Por padrão é ignorado, porque o bot roda
    num WhatsApp pessoal (ver BOT_ATENDER_DESCONHECIDOS).

A loja atendida (para clientes e visitantes) é a do último login feito no
sistema, de gestão ou de caixa; sem nenhum login, a de BOT_LOJA_PADRAO.
"""
import unicodedata
from pathlib import Path
from typing import Optional

from sqlalchemy.orm import Session

import models
from config.ambiente import BOT_ATENDER_DESCONHECIDOS, BOT_LOJA_PADRAO, ESTOQUE_LIMITE_ALERTA
from config.horario import agora
from config.telefone import chave_telefone
from services.dashboardService import DashboardService
from services.encomendaService import STATUS_ABERTOS, encomenda_publica

TIPOS_LOJA = ("admin", "empresa")
ARQUIVO_REGRAS = Path(__file__).resolve().parent.parent / "config" / "regras_loja.md"


def normalizar(texto: Optional[str]) -> str:
    """Minúsculas e sem acentos, para buscas tolerantes ("acucar" acha "Açúcar")."""
    sem_acento = unicodedata.normalize("NFKD", texto or "").encode("ascii", "ignore").decode()
    return " ".join(sem_acento.lower().split())


def casa_busca(termos: list, nome: str) -> bool:
    """Cada termo precisa ser o começo de alguma palavra do nome ("arr" acha "Arroz")."""
    palavras = normalizar(nome).split()
    return all(any(p.startswith(t) for p in palavras) for t in termos)


def loja_publica(loja: models.Usuario) -> dict:
    return {"id": loja.id, "nome": loja.nome}


def donos_da_loja(db: Session, loja_id: int) -> list:
    """Quem recebe os avisos da loja: o usuário dono, se tiver WhatsApp cadastrado."""
    dono = db.get(models.Usuario, loja_id)
    if dono and dono.telefone:
        return [{"nome": dono.nome, "telefone": dono.telefone}]
    return []


def cliente_publico(cliente: models.Cliente) -> dict:
    return {
        "id": cliente.id,
        "nome": cliente.nome,
        "telefone": cliente.telefone,
        "divida": round(cliente.divida or 0, 2),
        "prazoDivida": cliente.prazoDivida or None,
    }


class BotService:
    def __init__(self, db: Session):
        self.db = db

    # --- lojas -------------------------------------------------------------

    def loja_ativa(self) -> models.Usuario:
        lojas = self.db.query(models.Usuario).filter(models.Usuario.tipo.in_(TIPOS_LOJA))
        loja = (
            lojas.filter(models.Usuario.ultimoAcesso.isnot(None))
            .order_by(models.Usuario.ultimoAcesso.desc())
            .first()
            or lojas.filter(models.Usuario.login == BOT_LOJA_PADRAO).first()
            or lojas.order_by(models.Usuario.id).first()
        )
        if not loja:
            raise ValueError("Nenhuma loja cadastrada.")
        return loja

    def loja(self, loja_id: int) -> models.Usuario:
        loja = self.db.get(models.Usuario, loja_id)
        if not loja or loja.tipo not in TIPOS_LOJA:
            raise ValueError("Loja não encontrada.")
        return loja

    # --- quem está falando ---------------------------------------------------

    def _cliente_por_telefone(self, loja_id: int, chave: Optional[str]) -> Optional[models.Cliente]:
        if not chave:
            return None
        clientes = (
            self.db.query(models.Cliente)
            .filter(models.Cliente.usuario_id == loja_id, models.Cliente.telefone.isnot(None))
            .order_by(models.Cliente.id)
        )
        return next((c for c in clientes if chave_telefone(c.telefone) == chave), None)

    def identificar(self, telefone: str, autoconversa: bool = False) -> dict:
        """Decide se o bot responde e com qual perfil.

        autoconversa=True é o chat do dono do número consigo mesmo, usado para
        simular um cliente: nunca entra no modo dono.
        """
        resposta = {
            "atender": False,
            "perfil": "visitante",
            "telefone": telefone,
            "nome": None,
            "loja": None,
            "cliente": None,
            "regras": ARQUIVO_REGRAS.read_text(encoding="utf-8").strip() if ARQUIVO_REGRAS.exists() else "",
            "motivo": None,
        }
        chave = chave_telefone(telefone)
        if not chave:
            resposta["motivo"] = "Telefone inválido."
            return resposta

        if not autoconversa:
            donos = self.db.query(models.Usuario).filter(
                models.Usuario.tipo.in_(TIPOS_LOJA), models.Usuario.telefone.isnot(None)
            )
            dono = next((u for u in donos if chave_telefone(u.telefone) == chave), None)
            if dono:
                resposta.update(atender=True, perfil="dono", nome=dono.nome, loja=loja_publica(dono))
                return resposta

        loja = self.loja_ativa()
        resposta["loja"] = loja_publica(loja)

        cliente = self._cliente_por_telefone(loja.id, chave)
        if cliente:
            cliente.whatsappEm = agora()
            self.db.commit()
            resposta.update(atender=True, perfil="cliente", nome=cliente.nome, cliente=cliente_publico(cliente))
            return resposta

        resposta["atender"] = autoconversa or BOT_ATENDER_DESCONHECIDOS
        if not resposta["atender"]:
            resposta["motivo"] = "Número não cadastrado: o bot só atende donos e clientes cadastrados."
        return resposta

    # --- catálogo e encomendas -----------------------------------------------

    def catalogo(self, loja_id: int, busca: Optional[str] = None, limite: int = 60) -> list:
        self.loja(loja_id)
        produtos = (
            self.db.query(models.Estoque)
            .filter(models.Estoque.usuario_id == loja_id)
            .order_by(models.Estoque.produto)
            .all()
        )
        if busca and busca.strip():
            termos = normalizar(busca).split()
            produtos = [
                p for p in produtos
                if p.codigoBarra == busca.strip() or casa_busca(termos, p.produto)
            ]
        return [
            {
                "produto": p.produto,
                "codigoBarra": p.codigoBarra,
                "preco": round(p.preco, 2),
                "quantidade": p.quantidade,
                "disponivel": p.quantidade > 0,
            }
            for p in produtos[:limite]
        ]

    @staticmethod
    def _resolver_produto(produtos: list, texto: str) -> models.Estoque:
        texto = (texto or "").strip()
        alvo = normalizar(texto)
        if not alvo:
            raise ValueError("Informe o nome do produto.")

        exatos = [p for p in produtos if p.codigoBarra == texto or normalizar(p.produto) == alvo]
        if len(exatos) == 1:
            return exatos[0]

        candidatos = [p for p in produtos if casa_busca(alvo.split(), p.produto)]
        if len(candidatos) > 1:
            # "sal" → prefere "Sal Refinado" a "Manteiga com Sal".
            comecam = [p for p in candidatos if normalizar(p.produto).startswith(alvo)]
            if len(comecam) == 1:
                return comecam[0]
        if len(candidatos) == 1:
            return candidatos[0]
        if not candidatos:
            raise ValueError(f"Não encontrei '{texto}' no catálogo da loja.")
        nomes = "; ".join(p.produto for p in candidatos[:6])
        raise ValueError(f"Mais de um produto corresponde a '{texto}': {nomes}. Pergunte ao cliente qual deles.")

    def criar_encomenda(self, loja_id: int, telefone: str, itens: list, nome: Optional[str] = None,
                        retirada: Optional[str] = None, observacao: Optional[str] = None) -> dict:
        loja = self.loja(loja_id)
        if not itens:
            raise ValueError("A encomenda precisa de pelo menos um item.")

        produtos = self.db.query(models.Estoque).filter(models.Estoque.usuario_id == loja.id).all()

        pedidos = {}  # produto -> quantidade (itens repetidos são somados)
        for item in itens:
            quantidade = int(item.get("quantidade") or 0)
            if quantidade <= 0:
                raise ValueError(f"Quantidade inválida para '{item.get('produto')}'.")
            produto = self._resolver_produto(produtos, item.get("produto"))
            pedidos[produto] = pedidos.get(produto, 0) + quantidade

        for produto, quantidade in pedidos.items():
            if produto.quantidade <= 0:
                raise ValueError(f"{produto.produto} está esgotado.")
            if quantidade > produto.quantidade:
                raise ValueError(f"Só temos {produto.quantidade} unidade(s) de {produto.produto}.")

        cliente = self._cliente_por_telefone(loja.id, chave_telefone(telefone))
        encomenda = models.Encomenda(
            usuario_id=loja.id,
            cliente_id=cliente.id if cliente else None,
            nomeCliente=(cliente.nome if cliente else (nome or "").strip()) or "Cliente do WhatsApp",
            telefone=telefone,
            total=round(sum(p.preco * q for p, q in pedidos.items()), 2),
            status="pendente",
            retirada=(retirada or "").strip() or None,
            observacao=(observacao or "").strip() or None,
            origem="whatsapp",
            dataCriacao=agora(),
        )
        encomenda.itens = [
            models.EncomendaItem(
                estoque_id=p.id, produto=p.produto, codigoBarra=p.codigoBarra,
                quantidade=q, precoUnitario=p.preco,
            )
            for p, q in pedidos.items()
        ]
        self.db.add(encomenda)
        self.db.commit()
        self.db.refresh(encomenda)
        return encomenda_publica(encomenda)

    def encomendas_do_cliente(self, loja_id: int, telefone: str, limite: int = 5) -> list:
        chave = chave_telefone(telefone)
        if not chave:
            return []
        encomendas = (
            self.db.query(models.Encomenda)
            .filter(models.Encomenda.usuario_id == loja_id)
            .order_by(models.Encomenda.dataCriacao.desc())
            .all()
        )
        return [encomenda_publica(e) for e in encomendas if chave_telefone(e.telefone) == chave][:limite]

    # --- dono ----------------------------------------------------------------

    def resumo_dono(self, loja_id: int) -> dict:
        loja = self.loja(loja_id)
        resumo = DashboardService(self.db, loja.id).resumo(limite_vendas=3, limite_estoque=0)

        estoque_baixo = (
            self.db.query(models.Estoque)
            .filter(models.Estoque.usuario_id == loja.id, models.Estoque.quantidade <= ESTOQUE_LIMITE_ALERTA)
            .order_by(models.Estoque.quantidade, models.Estoque.produto)
            .all()
        )
        abertas = (
            self.db.query(models.Encomenda)
            .filter(models.Encomenda.usuario_id == loja.id, models.Encomenda.status.in_(STATUS_ABERTOS))
            .order_by(models.Encomenda.dataCriacao)
            .all()
        )
        devedores = (
            self.db.query(models.Cliente)
            .filter(models.Cliente.usuario_id == loja.id, models.Cliente.divida > 0)
            .order_by(models.Cliente.divida.desc())
            .limit(5)
            .all()
        )
        produtos = dict(resumo["produtos"])
        produtos.pop("menor_estoque", None)
        return {
            "loja": loja_publica(loja),
            "hoje": resumo["hoje"],
            "vendas": {k: resumo["vendas"][k] for k in ("hoje_quantidade", "hoje_total", "total_registradas")},
            "ultimas_vendas": resumo["vendas"]["ultimas"],
            "produtos": produtos,
            "limite_estoque_baixo": ESTOQUE_LIMITE_ALERTA,
            "estoque_baixo": [{"produto": p.produto, "quantidade": p.quantidade} for p in estoque_baixo],
            "encomendas_abertas": [encomenda_publica(e) for e in abertas],
            "clientes": resumo["clientes"],
            "maiores_devedores": [cliente_publico(c) for c in devedores],
        }

    def resumos_diarios(self) -> list:
        """Um resumo por loja cujo dono tem WhatsApp cadastrado (para o envio das 20h)."""
        lojas = (
            self.db.query(models.Usuario)
            .filter(models.Usuario.tipo.in_(TIPOS_LOJA), models.Usuario.telefone.isnot(None))
            .order_by(models.Usuario.id)
            .all()
        )
        return [{"donos": donos_da_loja(self.db, loja.id), **self.resumo_dono(loja.id)} for loja in lojas if loja.telefone.strip()]
