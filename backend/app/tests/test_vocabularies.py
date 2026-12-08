# from fastapi.testclient import TestClient
# from app.main import app

# client = TestClient(app)
# def test_create_vocabulary():
#     response = client.post("/api/v1/vocabularies", json={"id": "v1", "name": "Test Vocabulary"})
#     assert response.status_code == 201
#     assert response.json()["id"] == "v1"
#     assert response.json()["name"] == "Test Vocabulary"

# def test_get_vocabularies():
#     response = client.get("/api/v1/vocabularies")
#     assert response.status_code == 200
#     assert isinstance(response.json(), list)

# def test_get_specific_vocabulary():
#     response = client.get("/api/v1/vocabularies/v1")
#     assert response.status_code == 200
#     assert response.json()["name"] == "Test Vocabulary"

# def test_delete_vocabulary():
#     response = client.delete("/api/v1/vocabularies/v1")
#     assert response.status_code == 204

# def test_delete_nonexistent_vocabulary():
#     response = client.delete("/api/v1/vocabularies/nonexistent")
#     assert response.status_code == 404

# def test_create_vocabulary_for_concepts():
#     response = client.post("/api/v1/vocabularies", json={"id": "v2", "name": "Concept Vocabulary"})
#     assert response.status_code == 201

# def test_create_concept():
#     response = client.post("/api/v1/vocabularies/v2/concepts", json={"id": "c1", "name": "Concept One"})
#     assert response.status_code == 201
#     assert response.json()["id"] == "c1"

# def test_get_concepts():
#     response = client.get("/api/v1/vocabularies/v2/concepts")
#     assert response.status_code == 200
#     assert isinstance(response.json(), list)

# def test_get_specific_concept():
#     response = client.get("/api/v1/vocabularies/v2/concepts/c1")
#     assert response.status_code == 200
#     assert response.json()["name"] == "Concept One"

# def test_delete_concept():
#     response = client.delete("/api/v1/vocabularies/v2/concepts/c1")
#     assert response.status_code == 204

# def test_delete_nonexistent_concept():
#     response = client.delete("/api/v1/vocabularies/v2/concepts/nonexistent")
#     assert response.status_code == 404


from datetime import datetime, timezone

from app.library.file_parser import parse_concepts_file
from app.models_db import Vocabulary

CONCEPT_COLUMNS = [
    "concept_id",
    "concept_name",
    "domain_id",
    "vocabulary_id",
    "concept_class_id",
    "standard_concept",
    "concept_code",
    "valid_start_date",
    "valid_end_date",
    "invalid_reason",
]


def test_parsed_athena_concepts_save_with_utc_dates(tmp_path, session, sample_user):
    """Athena dates (YYYYMMDD, no timezone) must save; the database rejects naive datetimes."""
    concept_file = tmp_path / "CONCEPT.csv"
    concept_file.write_text(
        "\t".join(CONCEPT_COLUMNS)
        + "\n1112807\tAspirin\tDrug\tRxNorm\tIngredient\tS\t1191\t19700101\t20991231\t\n"
    )
    vocabulary = Vocabulary(name="RxNorm", user_id=sample_user.id)
    session.add(vocabulary)
    session.commit()

    concept, _vocabulary_name = next(
        parse_concepts_file(str(concept_file), CONCEPT_COLUMNS, [])
    )
    concept.vocabulary_id = vocabulary.id
    session.add(concept)
    session.commit()
    session.refresh(concept)

    assert concept.valid_start_date == datetime(1970, 1, 1, tzinfo=timezone.utc)
