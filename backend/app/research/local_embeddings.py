"""Optional local sentence-transformer ranking; no hosted embedding API is used."""

from collections.abc import Sequence


class LocalSentenceTransformer:
    def __init__(self, model_name: str) -> None:
        self._model_name = model_name
        self._model = None

    def _get_model(self):
        if self._model is None:
            try:
                from sentence_transformers import SentenceTransformer
            except ImportError as exc:
                raise RuntimeError("Optional local embedding dependencies are not installed.") from exc

            # Only use weights already present on disk. Enabling this option never
            # starts an implicit model download or calls a hosted embedding provider.
            self._model = SentenceTransformer(self._model_name, local_files_only=True)
        return self._model

    def similarities(self, query: str, passages: Sequence[str]) -> list[float]:
        vectors = self._get_model().encode([query, *passages], normalize_embeddings=True)
        query_vector = vectors[0]
        return [float(query_vector @ vector) for vector in vectors[1:]]
