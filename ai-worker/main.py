from fastapi import FastAPI

app = FastAPI(title="Dev-Doc Q&A AI Worker", version="0.1.0")


@app.get("/health")
def health_check():
    return {"status": "ok"}


# TODO: POST /api/v1/documents/process (S3 download -> chunking -> pgvector -> Exaone 2.5 questions)
# TODO: POST /api/v1/chat (pgvector Top-K=3 search -> Exaone 2.5 RAG answer)
