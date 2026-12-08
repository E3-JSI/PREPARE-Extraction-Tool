"""Allow deletion of records used for validation.

Revision ID: 017
Revises: 016
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


revision: str = "017"
down_revision: Union[str, None] = "016"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


LINK_TABLE = "validation_set_record_link"
RECORD_FK = "validation_set_record_link_record_id_fkey"
RECORD_INDEX = "ix_validation_set_record_link_record_id"


def _replace_record_fk(ondelete: str) -> None:
    op.drop_constraint(RECORD_FK, LINK_TABLE, type_="foreignkey")
    op.create_foreign_key(
        RECORD_FK, LINK_TABLE, "record", ["record_id"], ["id"], ondelete=ondelete
    )


def upgrade() -> None:
    op.add_column(
        "validation_set", sa.Column("original_record_count", sa.Integer(), nullable=True)
    )
    op.execute(
        """
        UPDATE validation_set
        SET original_record_count = (
            SELECT COUNT(*)
            FROM validation_set_record_link
            WHERE validation_set_id = validation_set.id
        )
        """
    )
    op.alter_column(
        "validation_set", "original_record_count", existing_type=sa.Integer(), nullable=False
    )
    op.create_index(RECORD_INDEX, LINK_TABLE, ["record_id"])
    _replace_record_fk("CASCADE")


def downgrade() -> None:
    incomplete_set = op.get_bind().execute(
        sa.text(
            """
            SELECT 1
            FROM validation_set
            WHERE original_record_count <> (
                SELECT COUNT(*)
                FROM validation_set_record_link
                WHERE validation_set_id = validation_set.id
            )
            LIMIT 1
            """
        )
    ).first()
    if incomplete_set is not None:
        raise RuntimeError(
            "Cannot downgrade revision 017 while incomplete validation sets exist. "
            "Revision 016 would allow those sets to be reused."
        )

    _replace_record_fk("RESTRICT")
    op.drop_index(RECORD_INDEX, table_name=LINK_TABLE)
    op.drop_column("validation_set", "original_record_count")
