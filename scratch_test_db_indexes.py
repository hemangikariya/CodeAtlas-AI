import asyncio
import os
import sys

# Set environment
os.environ["ENVIRONMENT"] = "development"
sys.path.append("D:\\CodeAtlas AI")

from backend.app.adapters.database.base import AsyncSessionLocal
from sqlalchemy import text

async def main():
    print("Connecting to PostgreSQL to check indexes...")
    async with AsyncSessionLocal() as db:
        # 1. Check pgvector extension status
        ext_res = await db.execute(text("SELECT extname, extversion FROM pg_extension WHERE extname = 'vector'"))
        ext = ext_res.first()
        if ext:
            print(f"pgvector extension is ENABLED (version: {ext.extversion})")
        else:
            print("pgvector extension is NOT enabled!")

        # 2. Check indexes on key columns
        print("\n--- Inspecting Table Indexes ---")
        index_query = """
        SELECT
            tablename,
            indexname,
            indexdef
        FROM
            pg_indexes
        WHERE
            schemaname = 'public' AND
            tablename IN ('embeddings', 'code_chunks', 'files')
        ORDER BY
            tablename,
            indexname;
        """
        idx_res = await db.execute(text(index_query))
        rows = idx_res.all()
        for row in rows:
            print(f"Table: {row.tablename:<15} Index: {row.indexname:<30} Def: {row.indexdef}")

        # 3. Check column types for embeddings
        print("\n--- Column Types for 'embeddings' ---")
        col_query = """
        SELECT column_name, data_type, udt_name 
        FROM information_schema.columns 
        WHERE table_name = 'embeddings';
        """
        col_res = await db.execute(text(col_query))
        for col in col_res.all():
            print(f"Column: {col.column_name:<20} Data Type: {col.data_type:<15} UDT Name: {col.udt_name}")

        # 4. Execute EXPLAIN ANALYZE on our query
        print("\n--- EXPLAIN ANALYZE Similarity Search ---")
        explain_query = """
        EXPLAIN (ANALYZE, BUFFERS)
        SELECT embeddings.chunk_id, 1.0 - (embeddings.vector <=> :query_vector) AS similarity 
        FROM embeddings 
        JOIN code_chunks ON code_chunks.id = embeddings.chunk_id 
        JOIN files ON files.id = code_chunks.file_id 
        WHERE files.snapshot_id = :snapshot_id 
        ORDER BY (embeddings.vector <=> :query_vector) ASC 
        LIMIT 5;
        """
        # Let's generate a dummy query vector (384 float dimensions)
        dummy_vec = str([0.1] * 384)
        dummy_snap = "480e3e40-75da-4882-b2b0-c748deef3f2e"
        
        try:
            exp_res = await db.execute(text(explain_query), {
                "query_vector": dummy_vec,
                "snapshot_id": dummy_snap
            })
            for line in exp_res.all():
                print(line[0])
        except Exception as e:
            print(f"Explain failed: {str(e)}")

if __name__ == "__main__":
    asyncio.run(main())

