"""add teacher role and course teacher assignment

Revision ID: 0002_teacher_role
Revises: 0001_initial_schema
Create Date: 2026-12-03 10:15:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0002_teacher_role"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column(
        "users",
        "role",
        existing_type=sa.Enum("admin", "student", name="userrole"),
        type_=sa.Enum("admin", "teacher", "student", name="userrole"),
        existing_nullable=False,
        nullable=False,
    )
    op.add_column("courses", sa.Column("teacher_id", sa.Integer(), nullable=True))
    op.create_index(op.f("ix_courses_teacher_id"), "courses", ["teacher_id"], unique=False)
    op.create_foreign_key(
        "fk_courses_teacher_id_users",
        "courses",
        "users",
        ["teacher_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    op.drop_constraint("fk_courses_teacher_id_users", "courses", type_="foreignkey")
    op.drop_index(op.f("ix_courses_teacher_id"), table_name="courses")
    op.drop_column("courses", "teacher_id")
    op.alter_column(
        "users",
        "role",
        existing_type=sa.Enum("admin", "teacher", "student", name="userrole"),
        type_=sa.Enum("admin", "student", name="userrole"),
        existing_nullable=False,
        nullable=False,
    )
