"""Tests for Phase 0 setup: health endpoint, CORS, errors, and repository."""

from fastapi.testclient import TestClient
from pydantic import BaseModel, Field

from app.core.exceptions import ConflictException
from app.main import app, create_app
from app.repositories.in_memory import InMemoryRepository

client = TestClient(app)


def test_health_check_returns_200_and_standard_format() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200

    body = response.json()
    assert body["success"] is True
    assert body["message"] == "FoodLoop API is running"
    assert body["data"]["status"] == "healthy"
    assert "app" in body["data"]
    assert "version" in body["data"]
    assert "environment" in body["data"]


def test_docs_page_loads() -> None:
    response = client.get("/docs")
    assert response.status_code == 200
    assert "Swagger UI" in response.text


def test_cors_allows_default_frontend_origin() -> None:
    response = client.options(
        "/api/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_not_found_uses_standard_error_format() -> None:
    response = client.get("/api/does-not-exist")
    assert response.status_code == 404

    body = response.json()
    assert body["success"] is False
    assert body["message"] == "Not Found"
    assert isinstance(body["errors"], list)


def test_validation_error_uses_readable_422_format() -> None:
    temp_app = create_app()

    class SamplePayload(BaseModel):
        quantity: int = Field(gt=0)

    @temp_app.post("/_test/validate")
    def validate_endpoint(payload: SamplePayload) -> dict[str, int]:
        return {"quantity": payload.quantity}

    temp_client = TestClient(temp_app)
    response = temp_client.post("/_test/validate", json={"quantity": -5})
    assert response.status_code == 422

    body = response.json()
    assert body["success"] is False
    assert "Validation failed" in body["message"]
    assert len(body["errors"]) == 1
    assert body["errors"][0]["field"] == "quantity"
    assert isinstance(body["errors"][0]["message"], str)


def test_app_exception_uses_standard_error_format() -> None:
    temp_app = create_app()

    @temp_app.get("/_test/conflict")
    def conflict_endpoint() -> None:
        raise ConflictException("Already exists")

    temp_client = TestClient(temp_app)
    response = temp_client.get("/_test/conflict")
    assert response.status_code == 409

    body = response.json()
    assert body == {
        "success": False,
        "message": "Already exists",
        "errors": ["Already exists"],
    }


def test_in_memory_repository_crud_and_isolation() -> None:
    repo: InMemoryRepository[dict[str, object]] = InMemoryRepository()

    created = repo.create({"id": "1", "name": "Rice", "tags": ["veg"]})
    created["tags"].append("mutated")  # type: ignore[union-attr]

    fetched = repo.get_by_id("1")
    assert fetched is not None
    assert fetched["tags"] == ["veg"]

    assert len(repo.list_all()) == 1

    updated = repo.update("1", {"id": "1", "name": "Cooked Rice", "tags": ["veg"]})
    assert updated is not None
    assert updated["name"] == "Cooked Rice"
    assert repo.get_by_id("1")["name"] == "Cooked Rice"  # type: ignore[index]

    assert repo.update("999", {"id": "999", "name": "Ghost"}) is None
    assert repo.delete("1") is True
    assert repo.delete("1") is False
    assert repo.list_all() == []

    repo.create({"id": "2", "name": "Bread"})
    repo.clear()
    assert repo.list_all() == []
