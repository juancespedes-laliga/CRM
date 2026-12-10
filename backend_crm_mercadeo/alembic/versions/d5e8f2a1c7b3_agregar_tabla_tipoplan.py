"""agregar tabla mercadeo_crm_tipoplan

Revision ID: d5e8f2a1c7b3
Revises: c9a1e7d2b3f4
Create Date: 2026-12-10 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd5e8f2a1c7b3'
down_revision: Union[str, Sequence[str], None] = 'c9a1e7d2b3f4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# Valores iniciales: los que antes estaban fijos en el frontend
# (frontend/src/features/plan-liga/constants/tiposPlan.constants.ts).
TIPOS_PLAN_INICIALES = [
    "EEP GC", "MAGNETRON", "NUCLEO", "CAFE Y MODA", "ENERGIA", "FRISBY",
    "DISEÑOS", "CORREDORES", "CODEGAR", "EEP", "REFRIGERAR", "LIGA",
    "INTEGRIDAD", "CORTESIA", "MAXTICAFE", "MOVITRAM", "PEREIRA PLAZA",
    "CAMARA DOSQUEBRADAS", "SAN JOSE", "VOLUNTARIA", "MACARENA",
    "CM ESTRUCTURAS", "INTERANDINA", "CARDER", "SERRANO", "PARTICULAR",
    "MILLAN", "OKLA", "CYP", "Servimotos Occidente", "NOMA", "VOLUNTARIA-50",
    "CAMARA", "JT", "DISEÑOS CON ESTILO", "La Vidriera",
]


def upgrade() -> None:
    """Upgrade schema."""
    tabla = op.create_table(
        "mercadeo_crm_tipoplan",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("nombre", sa.String(length=30), nullable=False),
        sa.Column("estado", sa.Boolean(), nullable=False, server_default=sa.text("1")),
        sa.Column("fecha_creacion", sa.DateTime(), nullable=True, server_default=sa.text("SYSDATE")),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("nombre", name="uq_tipoplan_nombre"),
    )

    # Autonumeracion de "id" (secuencia + trigger BEFORE INSERT): mismo patron
    # que mercadeo_crm_titular_color y mercadeo_crm_auditoria.
    conn = op.get_bind()
    conn.exec_driver_sql(
        "CREATE SEQUENCE seq_tipoplan START WITH 1 INCREMENT BY 1 NOCACHE"
    )
    conn.exec_driver_sql(
        """
        CREATE OR REPLACE TRIGGER trg_tipoplan_bi
        BEFORE INSERT ON mercadeo_crm_tipoplan
        FOR EACH ROW
        WHEN (NEW.id IS NULL)
        BEGIN
            SELECT seq_tipoplan.NEXTVAL INTO :NEW.id FROM dual;
        END;
        """
    )

    op.bulk_insert(tabla, [{"nombre": n} for n in TIPOS_PLAN_INICIALES])


def downgrade() -> None:
    """Downgrade schema."""
    conn = op.get_bind()
    conn.exec_driver_sql(
        """
        BEGIN
            EXECUTE IMMEDIATE 'DROP TRIGGER trg_tipoplan_bi';
        EXCEPTION
            WHEN OTHERS THEN
                IF SQLCODE != -4080 THEN RAISE; END IF;
        END;
        """
    )
    conn.exec_driver_sql(
        """
        BEGIN
            EXECUTE IMMEDIATE 'DROP SEQUENCE seq_tipoplan';
        EXCEPTION
            WHEN OTHERS THEN
                IF SQLCODE != -2289 THEN RAISE; END IF;
        END;
        """
    )
    op.drop_table("mercadeo_crm_tipoplan")
