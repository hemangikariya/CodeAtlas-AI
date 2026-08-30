import uuid
from typing import List, Dict, Any, Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func, bindparam, Float

from backend.app.knowledge.vector_store.base_vector_store import BaseVectorStore
from backend.app.adapters.models.embedding_model import EmbeddingModel
from backend.app.adapters.models.code_chunk_model import CodeChunkModel
from backend.app.adapters.models.file_model import FileModel

class PgVectorStore(BaseVectorStore):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def add_embeddings(
        self,
        chunk_ids: List[str],
        vectors: List[List[float]],
        provider: str,
        version: str
    ) -> None:
        for cid, vec in zip(chunk_ids, vectors):
            model = EmbeddingModel(
                id=uuid.uuid4(),
                chunk_id=uuid.UUID(cid),
                vector=vec,
                embedding_dimension=len(vec),
                embedding_version=version,
                provider=provider
            )
            self.db.add(model)
        await self.db.flush()

    async def similarity_search(
        self,
        snapshot_id: str,
        query_vector: List[float],
        top_k: int = 5,
        search_type: str = "ALL"
    ) -> List[Tuple[str, float]]:
        sid = uuid.UUID(snapshot_id)
        
        # Explicitly bind the query vector parameter with SafeVector type
        bind_vector = bindparam("query_vector", value=query_vector, type_=EmbeddingModel.vector.type)
        
        # We query and calculate cosine similarity
        # Cosine distance operator is represented by: EmbeddingModel.vector.op('<=>')(bind_vector)
        # Cosine similarity = 1 - Cosine distance
        stmt = (
            select(
                EmbeddingModel.chunk_id,
                (1.0 - EmbeddingModel.vector.op('<=>', return_type=Float)(bind_vector)).label("similarity")
            )
            .join(CodeChunkModel, CodeChunkModel.id == EmbeddingModel.chunk_id)
            .join(FileModel, FileModel.id == CodeChunkModel.file_id)
            .filter(FileModel.snapshot_id == sid)
        )
        
        # Apply search-type/category database filters
        if search_type == "FUNCTION":
            stmt = stmt.filter(CodeChunkModel.type.in_(["FUNCTION", "METHOD"]))
        elif search_type == "CLASS":
            stmt = stmt.filter(CodeChunkModel.type.in_(["CLASS", "INTERFACE", "ENUM"]))
        elif search_type == "DOCUMENTATION":
            from sqlalchemy import or_
            stmt = stmt.filter(
                or_(
                    CodeChunkModel.type.in_(["README", "DOCUMENTATION"]),
                    FileModel.path.ilike("%readme%"),
                    FileModel.path.ilike("%.md%"),
                    FileModel.path.ilike("%.markdown%"),
                    FileModel.path.ilike("%documentation%"),
                    FileModel.path.ilike("%docs%")
                )
            )
        elif search_type == "API":
            from sqlalchemy import or_
            stmt = stmt.filter(
                or_(
                    FileModel.path.ilike("%app.py%"),
                    FileModel.path.ilike("%api%"),
                    FileModel.path.ilike("%route%"),
                    FileModel.path.ilike("%controller%")
                )
            )
        elif search_type == "DEPENDENCY":
            from sqlalchemy import or_
            stmt = stmt.filter(
                or_(
                    FileModel.path.ilike("%requirements.txt%"),
                    FileModel.path.ilike("%pyproject.toml%"),
                    FileModel.path.ilike("%package.json%"),
                    FileModel.path.ilike("%package-lock.json%"),
                    FileModel.path.ilike("%pnpm-lock.yaml%"),
                    FileModel.path.ilike("%yarn.lock%"),
                    FileModel.path.ilike("%Pipfile%"),
                    FileModel.path.ilike("%Pipfile.lock%"),
                    FileModel.path.ilike("%poetry.lock%"),
                    FileModel.path.ilike("%setup.py%"),
                    FileModel.path.ilike("%setup.cfg%")
                )
            )
            
        stmt = (
            stmt.order_by(EmbeddingModel.vector.op('<=>', return_type=Float)(bind_vector).asc())
            .limit(top_k)
        )
        
        result = await self.db.execute(stmt)
        rows = result.all()
        return [(str(row.chunk_id), float(row.similarity)) for row in rows]
