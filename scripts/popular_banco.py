"""
Popula um ominpoint.db VAZIO (esquema já criado) com as contas dos donos do
projeto e dados de demonstração.

Cada dono recebe:
  - um login de gestão (Usuario, tipo "admin");
  - um login de caixa com o mesmo nome (para entrar no PDV pelo perfil Caixa);
  - uma loja própria com produtos, clientes, 30 dias de vendas e algumas
    encomendas feitas pelo WhatsApp.
Os dados são separados por conta (usuario_id), por isso cada um tem a sua loja.

Uso (na raiz do projeto, onde está o ominpoint.db que vai ser populado):
    SENHA_DONOS='...' python scripts/popular_banco.py

A senha nunca fica no código nem no banco (só o hash). O script se recusa a
rodar se o banco já tiver usuários.
"""
import os
import random
import sys
from datetime import timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from config.configBd import SessionLocal  # noqa: E402
from config.horario import agora  # noqa: E402
from config.security import get_password_hash  # noqa: E402
import models  # noqa: E402

DONOS = [
    ("joaovictor", "João Victor"),
    ("mayara", "Mayara"),
    ("jmarcelo", "José Marcelo"),
]

DIAS_DE_VENDAS = 30

# (produto, preço, quantidade em estoque)
PRODUTOS = [
    ("Arroz Branco Tipo 1 5kg", 27.90, 34),
    ("Feijão Carioca 1kg", 8.49, 52),
    ("Feijão Preto 1kg", 9.29, 18),
    ("Açúcar Cristal 1kg", 4.99, 60),
    ("Café Torrado e Moído 500g", 18.90, 25),
    ("Macarrão Espaguete 500g", 4.29, 70),
    ("Macarrão Parafuso 500g", 4.49, 4),
    ("Farinha de Mandioca 1kg", 7.80, 22),
    ("Flocão de Milho 500g", 2.99, 85),
    ("Óleo de Soja 900ml", 7.49, 40),
    ("Sal Refinado 1kg", 2.79, 45),
    ("Leite Integral 1L", 5.69, 0),
    ("Leite em Pó Integral 400g", 19.90, 12),
    ("Manteiga com Sal 200g", 12.90, 3),
    ("Margarina 500g", 8.99, 20),
    ("Queijo Mussarela kg", 49.90, 6),
    ("Presunto Fatiado kg", 34.90, 5),
    ("Ovos Brancos (dúzia)", 11.90, 30),
    ("Pão de Forma 500g", 8.79, 14),
    ("Biscoito Cream Cracker 400g", 6.49, 38),
    ("Biscoito Recheado Chocolate 130g", 3.29, 0),
    ("Achocolatado em Pó 400g", 9.49, 16),
    ("Refrigerante Cola 2L", 10.99, 48),
    ("Refrigerante Guaraná 2L", 8.99, 36),
    ("Suco de Caju 1L", 6.90, 2),
    ("Água Mineral 500ml", 2.00, 120),
    ("Cerveja Lata 350ml", 4.29, 96),
    ("Sabão em Pó 1kg", 14.90, 21),
    ("Detergente Líquido 500ml", 2.79, 55),
    ("Água Sanitária 1L", 4.59, 27),
    ("Papel Higiênico 12 rolos", 21.90, 15),
    ("Sabonete 85g", 2.49, 64),
    ("Creme Dental 90g", 4.99, 33),
    ("Shampoo 350ml", 15.90, 9),
    ("Molho de Tomate 340g", 2.99, 58),
    ("Extrato de Tomate 190g", 3.79, 0),
    ("Sardinha em Lata 125g", 6.49, 26),
    ("Milho Verde em Lata 170g", 4.19, 31),
    ("Banana Prata kg", 6.99, 19),
    ("Tomate kg", 8.49, 11),
]

# (nome, endereço, dívida, prazo)
CLIENTES = [
    ("Maria das Graças Oliveira", "Rua das Flores, 120 - Centro", 86.40, "Até 15/12"),
    ("Francisco Alves Pereira", "Av. Beira Mar, 455 - Meireles", 0.0, ""),
    ("Antônia Ferreira Lima", "Rua São José, 32 - Benfica", 152.75, "30 dias"),
    ("José Carlos Rodrigues", "Rua Padre Cícero, 890 - Messejana", 0.0, ""),
    ("Ana Paula Sousa", "Travessa Iracema, 14 - Aldeota", 39.90, "Até o dia 10"),
    ("Raimundo Nonato Costa", "Rua Major Facundo, 301 - Centro", 0.0, ""),
    ("Francisca Gomes da Silva", "Rua Castro Alves, 77 - Fátima", 210.00, "Próximo pagamento"),
    ("Pedro Henrique Martins", "Av. Bezerra de Menezes, 1500 - São Gerardo", 0.0, ""),
    ("Luciana Barbosa Ribeiro", "Rua Tibúrcio Cavalcante, 220 - Aldeota", 18.50, "15 dias"),
    ("Marcos Vinícius Araújo", "Rua Pinto Madeira, 63 - Centro", 0.0, ""),
    ("Sebastiana Moura Nunes", "Rua Dom Expedito, 410 - Parangaba", 64.30, "Até 20/12"),
    ("Carlos Eduardo Teixeira", "Av. Washington Soares, 3200 - Edson Queiroz", 0.0, ""),
    ("Juliana Cristina Melo", "Rua Monsenhor Bruno, 95 - Joaquim Távora", 0.0, ""),
    ("Benedito Cavalcante", "Rua General Sampaio, 512 - Centro", 97.15, "30 dias"),
]


def codigo_de_barras(indice: int) -> str:
    """EAN-13 fictício com dígito verificador válido."""
    base = f"789999{indice:06d}"
    soma = sum(int(d) * (3 if i % 2 else 1) for i, d in enumerate(base))
    return base + str((10 - soma % 10) % 10)


# (cliente, [(índice do produto em PRODUTOS, quantidade)], status, horas atrás, retirada)
ENCOMENDAS = [
    (0, [(0, 1), (1, 2), (4, 1)], "pendente", 1, "Amanhã às 9h"),
    (4, [(22, 2), (19, 1), (26, 6)], "pendente", 3, "Hoje às 18h"),
    (2, [(9, 2), (10, 1), (17, 1)], "confirmada", 5, "Hoje às 17h"),
    (7, [(27, 1), (28, 3), (30, 1)], "pronta", 20, "Quando puder passar"),
    (10, [(5, 4), (34, 4)], "entregue", 30, None),
    (12, [(23, 2)], "cancelada", 72, None),
]


def popular_loja(db, dono: models.Usuario, sorteio: random.Random) -> int:
    produtos = []
    for indice, (nome, preco, quantidade) in enumerate(PRODUTOS, start=1):
        produto = models.Estoque(
            produto=nome, preco=preco, quantidade=quantidade,
            codigoBarra=codigo_de_barras(indice), usuario_id=dono.id,
        )
        produtos.append(produto)
    db.add_all(produtos)

    clientes = []
    for indice, (nome, endereco, divida, prazo) in enumerate(CLIENTES, start=1):
        cliente = models.Cliente(
            nome=nome, endereco=endereco, telefone=f"(85) 90000-{indice:04d}",
            divida=divida, prazoDivida=prazo, usuario_id=dono.id,
        )
        clientes.append(cliente)
    db.add_all(clientes)
    db.flush()

    for cliente_idx, itens, status, horas, retirada in ENCOMENDAS:
        cliente = clientes[cliente_idx]
        linhas = [(produtos[i], qtd) for i, qtd in itens]
        criada = agora() - timedelta(hours=horas)
        encomenda = models.Encomenda(
            usuario_id=dono.id, cliente_id=cliente.id, nomeCliente=cliente.nome,
            telefone=cliente.telefone, status=status, retirada=retirada, origem="whatsapp",
            total=round(sum(p.preco * q for p, q in linhas), 2),
            dataCriacao=criada, dataAtualizacao=None if status == "pendente" else criada + timedelta(minutes=40),
        )
        encomenda.itens = [
            models.EncomendaItem(estoque_id=p.id, produto=p.produto, codigoBarra=p.codigoBarra,
                                 quantidade=q, precoUnitario=p.preco)
            for p, q in linhas
        ]
        db.add(encomenda)

    # Vendas dos últimos dias, no horário de Brasília, entre 7h e 21h.
    # Os valores saem de cestas com os preços reais do catálogo.
    agora_br = agora()
    hoje = agora_br.replace(hour=0, minute=0, second=0, microsecond=0)
    vendas = 0
    for dias_atras in range(DIAS_DE_VENDAS, -1, -1):
        dia = hoje - timedelta(days=dias_atras)
        movimento = sorteio.randint(14, 24) if dia.weekday() >= 4 else sorteio.randint(8, 16)
        horarios = sorted(
            dia + timedelta(hours=7, seconds=sorteio.randint(0, 14 * 3600))
            for _ in range(movimento)
        )
        for horario in horarios:
            if horario > agora_br:
                break
            cesta = sorteio.sample(PRODUTOS, sorteio.randint(1, 6))
            valor = round(sum(preco * sorteio.randint(1, 3) for _, preco, _ in cesta), 2)
            db.add(models.Movimentacao(
                valor=valor, tipo="SAIDA_VENDA", dataHora=horario, usuario_id=dono.id,
            ))
            vendas += 1
    return vendas


def main():
    senha = os.environ.get("SENHA_DONOS", "")
    if len(senha) < 6:
        sys.exit("Defina a variável SENHA_DONOS (mínimo 6 caracteres).")

    db = SessionLocal()
    try:
        if db.query(models.Usuario).count():
            sys.exit("O banco já tem usuários: rode o script num ominpoint.db vazio.")

        hash_senha = get_password_hash(senha)
        hoje = agora().date()

        for login, nome in DONOS:
            dono = models.Usuario(
                nome=nome, tipo="admin", login=login, senha=hash_senha, dataCriacao=hoje,
            )
            db.add(dono)
            db.flush()
            db.add(models.Caixa(
                nome=f"Caixa {nome}", login=login, senha=hash_senha,
                usuario_id=dono.id, dataCriacao=hoje,
            ))
            vendas = popular_loja(db, dono, random.Random(login))
            print(f"{login}: admin + caixa, {len(PRODUTOS)} produtos, {len(CLIENTES)} clientes, "
                  f"{vendas} vendas, {len(ENCOMENDAS)} encomendas")

        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    main()
