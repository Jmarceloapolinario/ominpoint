"""bot do WhatsApp e encomendas

- usuario.telefone: WhatsApp do dono (o bot o reconhece e manda os avisos);
- usuario.ultimo_acesso: último login (de gestão ou de um caixa da loja),
  usado para saber qual loja o bot atende;
- cliente.whatsapp_em: última mensagem do cliente ao bot (só quem já falou
  com a loja pelo WhatsApp pode receber cobrança);
- tabelas encomenda e encomenda_item.

Revision ID: 4f33adfc5a97
Revises: 94464cf0bc2c
Create Date: 2026-12-07 10:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '4f33adfc5a97'
down_revision: Union[str, Sequence[str], None] = '94464cf0bc2c'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('usuario', sa.Column('telefone', sa.String(), nullable=True))
    op.add_column('usuario', sa.Column('ultimo_acesso', sa.DateTime(), nullable=True))
    op.add_column('cliente', sa.Column('whatsapp_em', sa.DateTime(), nullable=True))

    op.create_table(
        'encomenda',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('usuario_id', sa.Integer(), sa.ForeignKey('usuario.id'), nullable=False),
        sa.Column('cliente_id', sa.Integer(), sa.ForeignKey('cliente.id'), nullable=True),
        sa.Column('nome_cliente', sa.String(), nullable=False),
        sa.Column('telefone', sa.String(), nullable=True),
        sa.Column('total', sa.Float(), nullable=False, server_default='0'),
        sa.Column('status', sa.String(), nullable=False, server_default='pendente'),
        sa.Column('retirada', sa.String(), nullable=True),
        sa.Column('observacao', sa.String(), nullable=True),
        sa.Column('origem', sa.String(), nullable=False, server_default='whatsapp'),
        sa.Column('data_criacao', sa.DateTime(), nullable=False),
        sa.Column('data_atualizacao', sa.DateTime(), nullable=True),
    )
    op.create_index('ix_encomenda_usuario_status', 'encomenda', ['usuario_id', 'status'])

    op.create_table(
        'encomenda_item',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('encomenda_id', sa.Integer(), sa.ForeignKey('encomenda.id'), nullable=False),
        sa.Column('estoque_id', sa.Integer(), sa.ForeignKey('estoque.id'), nullable=True),
        sa.Column('produto', sa.String(), nullable=False),
        sa.Column('codigo_barra', sa.String(), nullable=True),
        sa.Column('quantidade', sa.Integer(), nullable=False),
        sa.Column('preco_unitario', sa.Float(), nullable=False),
    )
    op.create_index('ix_encomenda_item_encomenda', 'encomenda_item', ['encomenda_id'])


def downgrade() -> None:
    op.drop_index('ix_encomenda_item_encomenda', table_name='encomenda_item')
    op.drop_table('encomenda_item')
    op.drop_index('ix_encomenda_usuario_status', table_name='encomenda')
    op.drop_table('encomenda')
    with op.batch_alter_table('cliente') as batch:
        batch.drop_column('whatsapp_em')
    with op.batch_alter_table('usuario') as batch:
        batch.drop_column('ultimo_acesso')
        batch.drop_column('telefone')
