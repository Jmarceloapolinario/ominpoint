"""adiciona usuario_id no estoque

Revision ID: 8e573eb1d1ec
Revises: 72338467d800
Create Date: 2026-10-02 ...
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '8e573eb1d1ec'
down_revision: Union[str, None] = '72338467d800'
branch_labels: Union[str, None] = None
depends_on: Union[str, None] = None


def upgrade() -> None:
    # Usando batch_alter_table para suportar SQLite
    with op.batch_alter_table('estoque', schema=None) as batch_op:
        batch_op.add_column(sa.Column('usuario_id', sa.Integer(), nullable=True)) # Começa nullable para evitar erro em dados antigos
        batch_op.create_foreign_key('fk_estoque_usuario', 'usuario', ['usuario_id'], ['id'])


def downgrade() -> None:
    with op.batch_alter_table('estoque', schema=None) as batch_op:
        batch_op.drop_constraint('fk_estoque_usuario', type_='foreignkey')
        batch_op.drop_column('usuario_id')