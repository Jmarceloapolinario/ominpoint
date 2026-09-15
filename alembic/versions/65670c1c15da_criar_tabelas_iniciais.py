"""criar tabelas iniciais

Revision ID: 65670c1c15da
Revises: fc122b7c3eac
Create Date: 2026-09-15 19:38:30.612775

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '65670c1c15da'
down_revision: Union[str, Sequence[str], None] = 'fc122b7c3eac'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
