from sqlalchemy import Column, String, Integer, DateTime, UUID, ForeignKey, Text
from sqlalchemy.types import TypeDecorator
from datetime import datetime
import json
import uuid

from backend.app.adapters.database.base import Base

def to_pg_vector(value, dim: int = 384):
    if value is None:
        return None
        
    from pgvector import Vector
    if isinstance(value, Vector):
        if value.dimensions() != dim:
            raise ValueError(f"Expected vector with dimension {dim}, got {value.dimensions()}")
        return value

    if isinstance(value, tuple):
        value = list(value)

    try:
        import numpy as np
        if isinstance(value, np.ndarray):
            if value.ndim != 1:
                raise ValueError("Expected 1-dimensional array for vector.")
            if value.shape[0] != dim:
                raise ValueError(f"Expected vector with dimension {dim}, got {value.shape[0]}")
            if not np.issubdtype(value.dtype, np.number):
                raise ValueError("Vector elements must be numeric.")
            return Vector(value)
    except ImportError:
        pass

    if isinstance(value, list):
        if len(value) != dim:
            raise ValueError(f"Expected vector with dimension {dim}, got {len(value)}")
        normalized = []
        for idx, x in enumerate(value):
            if isinstance(x, (int, float)):
                normalized.append(float(x))
            else:
                try:
                    normalized.append(float(x))
                except (TypeError, ValueError):
                    raise ValueError(f"Vector element at index {idx} must be numeric, got {type(x)}")
        return Vector(normalized)

    raise ValueError(f"Unsupported value type for Vector: {type(value)}")


class SafeVector(TypeDecorator):
    """
    SQLAlchemy Custom Type that uses pgvector.VECTOR in PostgreSQL
    and falls back to JSON-serialized TEXT in SQLite.
    """
    impl = Text
    cache_ok = True
    
    def __init__(self, dim: int = 384):
        super().__init__()
        self.dim = dim

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            try:
                from pgvector.sqlalchemy import VECTOR
                return dialect.type_descriptor(VECTOR(self.dim))
            except ImportError:
                pass
        return dialect.type_descriptor(Text)

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        if dialect.name == "postgresql":
            try:
                return to_pg_vector(value, self.dim)
            except ImportError:
                return value
        
        # For SQLite fallback, serialize to JSON string
        if hasattr(value, "to_list"):
            value = value.to_list()
        elif isinstance(value, tuple):
            value = list(value)
        elif hasattr(value, "tolist"):
            value = value.tolist()
        return json.dumps(value)


    def process_result_value(self, value, dialect):
        if value is None:
            return None
        if dialect.name == "postgresql":
            return value
        # For SQLite fallback, deserialize JSON string
        return json.loads(value)

class EmbeddingModel(Base):
    __tablename__ = "embeddings"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    chunk_id = Column(UUID(as_uuid=True), ForeignKey("code_chunks.id", ondelete="CASCADE"), nullable=False, index=True)
    vector = Column(SafeVector(384), nullable=False)
    embedding_dimension = Column(Integer, default=384, nullable=False)
    embedding_version = Column(String(50), default="v1", nullable=False)
    provider = Column(String(100), default="sentence-transformers", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
