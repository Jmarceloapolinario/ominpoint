"""Cria as tabelas restantes

Revision ID: 6fcae71496be
Revises: 0a6f5bff0e1c
Create Date: 2026-08-27 09:48:04.415300

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '6fcae71496be'
down_revision: Union[str, Sequence[str], None] = '0a6f5bff0e1c'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
