"""remove estoque_id de movimentacao

Revision ID: 069b82f7849a
Revises: da72fd55e679
Create Date: 2026-10-18 13:11:08.609183

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '069b82f7849a'
down_revision: Union[str, Sequence[str], None] = 'da72fd55e679'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Adicionando FK na tabela cliente com nome explícito (obrigatório no SQLite batch mode)
    with op.batch_alter_table('cliente', schema=None) as batch_op:
        batch_op.create_foreign_key('fk_cliente_usuario', 'usuario', ['usuario_id'], ['id'])

    # Modificações na tabela movimentacao usando batch mode
    with op.batch_alter_table('movimentacao', schema=None) as batch_op:
        batch_op.add_column(sa.Column('valor', sa.Float(), nullable=True))
        batch_op.drop_constraint(op.f('fk_movimentacao_estoque'), type_='foreignkey')
        batch_op.drop_column('estoque_id')


def downgrade() -> None:
    """Downgrade schema."""
    with op.batch_alter_table('movimentacao', schema=None) as batch_op:
        batch_op.add_column(sa.Column('estoque_id', sa.INTEGER(), nullable=True))
        batch_op.create_foreign_key(op.f('fk_movimentacao_estoque'), 'estoque', ['estoque_id'], ['id'])
        batch_op.drop_column('valor')

    with op.batch_alter_table('cliente', schema=None) as batch_op:
        batch_op.drop_constraint('fk_cliente_usuario', type_='foreignkey')