import pytest
import numpy as np
from pgvector import Vector
from sqlalchemy import create_engine, select, bindparam
from sqlalchemy.dialects import postgresql
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.adapters.models.embedding_model import SafeVector, to_pg_vector, EmbeddingModel

def test_to_pg_vector_valid():
    dim = 384
    # 1. list query vector
    lst = [0.1] * dim
    vec = to_pg_vector(lst, dim)
    assert isinstance(vec, Vector)
    assert vec.dimensions() == dim

    # 2. tuple query vector
    tpl = tuple([0.2] * dim)
    vec2 = to_pg_vector(tpl, dim)
    assert isinstance(vec2, Vector)
    assert vec2.dimensions() == dim

    # 3. numpy ndarray query vector
    arr = np.array([0.3] * dim, dtype=np.float32)
    vec3 = to_pg_vector(arr, dim)
    assert isinstance(vec3, Vector)
    assert vec3.dimensions() == dim

    # 4. pgvector.Vector query vector
    vec4 = to_pg_vector(vec, dim)
    assert vec4 is vec

    # 5. None value
    assert to_pg_vector(None, dim) is None


def test_to_pg_vector_invalid():
    dim = 384
    # Wrong dimensions
    with pytest.raises(ValueError, match="Expected vector with dimension"):
        to_pg_vector([0.1] * 10, dim)

    with pytest.raises(ValueError, match="Expected vector with dimension"):
        to_pg_vector(tuple([0.1] * 10), dim)

    with pytest.raises(ValueError, match="Expected vector with dimension"):
        to_pg_vector(np.array([0.1] * 10), dim)

    # Non-numeric elements
    with pytest.raises(ValueError, match="must be numeric"):
        to_pg_vector([0.1] * (dim - 1) + ["invalid"], dim)

    # Non-1D numpy array
    with pytest.raises(ValueError, match="Expected 1-dimensional array"):
        to_pg_vector(np.array([[0.1] * dim]), dim)


def test_safe_vector_sqlite_fallback():
    # SafeVector uses JSON string serialisation on sqlite
    sv = SafeVector(384)
    from sqlalchemy.dialects import sqlite
    dialect = sqlite.dialect()

    lst = [0.1] * 384
    val = sv.process_bind_param(lst, dialect)
    assert isinstance(val, str)
    assert "[0.1" in val

    # Result load
    res = sv.process_result_value(val, dialect)
    assert isinstance(res, list)
    assert len(res) == 384


def test_similarity_search_compilation():
    # Test that the operator query compiles to 'embeddings.vector <=> :query_vector'
    stmt = select(EmbeddingModel.vector.op('<=>')([0.1] * 384))
    compiled = stmt.compile(dialect=postgresql.dialect())
    sql_str = str(compiled)
    assert "embeddings.vector <=> " in sql_str
