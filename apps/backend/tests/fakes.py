"""Dobles de prueba sin dependencias externas."""

from collections.abc import Sequence
from typing import Any


class FakeRedis:
    """Redis mínimo en memoria con las operaciones que usa la caché de estado.

    Guarda las caducidades pedidas (``ttls``) para poder comprobarlas, y puede simularse caído
    con ``down = True``.
    """

    def __init__(self) -> None:
        """Crea un Redis vacío y disponible."""
        self.data: dict[str, str] = {}
        self.ttls: dict[str, int | None] = {}
        self.down = False
        self.calls = 0

    def _check(self) -> None:
        self.calls += 1
        if self.down:
            raise ConnectionError("Redis caído (simulado)")

    def get(self, name: str) -> Any:
        """Devuelve el valor o ``None``."""
        self._check()
        return self.data.get(name)

    def mget(self, keys: Sequence[str]) -> list[Any]:
        """Devuelve los valores de varias claves."""
        self._check()
        return [self.data.get(key) for key in keys]

    def set(self, name: str, value: str, ex: int | None = None) -> bool:
        """Guarda un valor y recuerda su caducidad."""
        self._check()
        self.data[name] = value
        self.ttls[name] = ex
        return True

    def delete(self, *names: str) -> int:
        """Borra claves."""
        self._check()
        removed = 0
        for name in names:
            removed += self.data.pop(name, None) is not None
            self.ttls.pop(name, None)
        return removed


def _get(document: dict[str, Any], dotted: str) -> Any:
    value: Any = document
    for part in dotted.split("."):
        value = value[part]
    return value


class FakeCollection:
    """Colección mínima en memoria: ``insert_many`` y ``find`` con igualdad y ``$in``."""

    def __init__(self) -> None:
        """Crea una colección vacía."""
        self.documents: list[dict[str, Any]] = []
        self.insert_calls = 0

    def insert_many(self, documents: list[dict[str, Any]], ordered: bool = True) -> None:
        """Guarda copias de los documentos."""
        self.insert_calls += 1
        self.documents.extend(dict(document) for document in documents)

    def find(self, query: dict[str, Any], projection: dict[str, Any] | None = None) -> list[Any]:
        """Devuelve los documentos que cumplen cada condición (igualdad o ``$in``)."""

        def matches(document: dict[str, Any]) -> bool:
            for field, condition in query.items():
                value = _get(document, field)
                if isinstance(condition, dict) and "$in" in condition:
                    if value not in condition["$in"]:
                        return False
                elif value != condition:
                    return False
            return True

        return [document for document in self.documents if matches(document)]


class FakeMongoDatabase:
    """Base MongoDB mínima: solo lo que usa ``insert_readings``."""

    def __init__(self) -> None:
        """Crea una base sin colecciones."""
        self.collections: dict[str, FakeCollection] = {}

    def __getitem__(self, name: str) -> FakeCollection:
        """Devuelve (creándola si hace falta) la colección."""
        return self.collections.setdefault(name, FakeCollection())
