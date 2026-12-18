# Python 3.14 + FastAPI + LangChain (CPU-only PyTorch)
FROM python:3.14-slim

WORKDIR /app

COPY requirements.txt .
# TODO: Install CPU-only PyTorch (>=2.9.0) and project dependencies
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu "torch>=2.9.0" \
    && pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
