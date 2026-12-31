# Python dependencies

Use Python 3.11 and run the commands below from the repository root (the directory containing `requirements.txt`, currently `C:\BuildProof`) in an activated virtual environment. The project README is in `BuildProof_Starter_Scaffold/buildproof-starter/README.md`; the dependency manifests live here at the repository root so there is only one set to maintain.

| File | When to use it | Install command from the repository root |
|---|---|---|
| `requirements.txt` | Normal local development: backend plus development/test tools. | `python -m pip install -r requirements.txt` |
| `requirements/backend.txt` | Backend runtime only, such as a future backend deployment. | `python -m pip install -r requirements/backend.txt` |
| `requirements/dev.txt` | Explicit development install; includes `backend.txt` and is equivalent to the root entry point. | `python -m pip install -r requirements/dev.txt` |
| `requirements/rag.txt` | Optional retrieval work, added to the local development environment. | `python -m pip install -r requirements.txt -r requirements/rag.txt` |

The include chain is `requirements.txt` -> `requirements/dev.txt` -> `requirements/backend.txt`. Package ranges are declared once. `rag.txt` contains only retrieval dependencies and is never included by the default install. Passing both files for the optional install lets pip consider the backend, development, and retrieval constraints together.

The backend set covers FastAPI, the minimal Uvicorn server, Pydantic validation, environment settings, HTTPX requests, the official OpenAI Python SDK for FreeModel synthesis, and the official `mcp` client SDK. The local Produck workflow plugin is separate from this runtime SDK. Installing these packages does not validate or connect Produck routes; the existing [route-validation gate](../docs/route-validation.md) still applies.

Development adds pytest, pytest-asyncio, Ruff (linting and formatting), and mypy (type checking). Installing test tools does not run tests.

Optional retrieval adds `rank-bm25` for keyword ranking and `sentence-transformers` for local semantic embeddings and similarity over per-run evidence. The baseline implements BM25 locally without requiring these extras. Sentence Transformers brings substantial dependencies, including PyTorch and Transformers; BuildProof loads only cached local model weights. These packages stay out of the default environment. No FAISS, vector database, hosted embedding SDK, or frontend packages are declared.

## Version choices and official references

Package names, published releases, Python requirements, and dependency declarations were reviewed on 2026-12-31. The lower bounds use the reviewed stable releases. Upper bounds keep 0.x packages within their current minor release and other packages within their current major release. These are dependency ranges, not a lockfile or an install-tested environment; future resolutions can differ. Recheck compatibility before widening ranges.

- [FastAPI version guidance](https://fastapi.tiangolo.com/deployment/versions/) and [0.170.8 metadata](https://github.com/fastapi/fastapi/blob/0.170.8/pyproject.toml): use a bounded FastAPI minor release and let FastAPI select Starlette.
- [Uvicorn installation](https://uvicorn.dev/installation/) and [0.58.0 metadata](https://github.com/Kludex/uvicorn/blob/0.58.0/pyproject.toml): the base package supplies the minimal ASGI server.
- [Pydantic releases](https://pypi.org/project/pydantic/), [settings documentation](https://docs.pydantic.dev/latest/concepts/pydantic_settings/), and [settings 2.16.4 metadata](https://github.com/pydantic/pydantic-settings/blob/v2.16.4/pyproject.toml): retain Pydantic 2.x and the separate `pydantic-settings` package. Settings already depends on `python-dotenv`, so it is not separately declared.
- [HTTPX 0.29.0 metadata](https://github.com/encode/httpx/blob/0.29.0/pyproject.toml): declares Python 3.10+, including support for Python 3.11.
- [OpenAI Python SDK 3.77.0](https://pypi.org/project/openai/3.77.0/) and [official usage guide](https://github.com/openai/openai-python): Python 3.10+, async client, custom base URL, explicit timeouts, and `max_retries=0`. This is the FreeModel client, not an OpenAI-hosted model dependency. It manages its HTTPX2 dependency separately from the application's HTTPX package. Adding the manifest entry does not install it into an existing environment.
- [MCP installation](https://py.sdk.modelcontextprotocol.io/get-started/installation/) and [2.4.1 metadata](https://github.com/modelcontextprotocol/python-sdk/blob/v2.4.1/pyproject.toml): the current stable SDK is 2.x and requires Python 3.11+. Its Pydantic and Uvicorn minimums overlap the backend ranges. MCP brings `httpx2` itself; the separate `httpx` declaration is for application requests. The MCP CLI extra is unnecessary for the runtime client.
- [pytest 9.2.0 metadata](https://github.com/pytest-dev/pytest/blob/9.2.0/pyproject.toml), [pytest-asyncio 1.5.0 metadata](https://github.com/pytest-dev/pytest-asyncio/blob/v1.5.0/pyproject.toml), [Ruff 0.17.8 metadata](https://github.com/astral-sh/ruff/blob/0.17.8/pyproject.toml), and [mypy 2.5.0 metadata](https://github.com/python/mypy/blob/v2.5.0/pyproject.toml): support Python 3.11; pytest 9.2 also satisfies pytest-asyncio's `pytest>=8.4` requirement.
- [Rank-BM25 package](https://pypi.org/project/rank-bm25/), [Sentence Transformers installation](https://www.sbert.net/docs/installation.html), and [6.3.0 metadata](https://github.com/huggingface/sentence-transformers/blob/v6.3.0/pyproject.toml): use the base retrieval packages without training, database, or acceleration extras.

No dependency installation, dependency-resolution run, or tests were performed as part of this manifest setup.
