import csv
import os
import sys
import pytest

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from bunk_api import app  # noqa: E402


@pytest.fixture
def client():
    app.config['TESTING'] = True
    with app.test_client() as test_client:
        yield test_client


def test_health_endpoint(client):
    res = client.get('/health')
    assert res.status_code == 200
    body = res.get_json()
    assert body['status'] == 'ok'
    assert body['model_loaded'] is True


def test_predict_safe_scenario(client):
    res = client.post(
        '/predict',
        json={
            'attendance_percentage': 92,
            'total_classes': 30,
            'classes_attended': 28,
            'class_importance': 'Low',
            'upcoming_test': False,
            'professor_strictness': 'Low',
        },
    )
    assert res.status_code == 200
    body = res.get_json()
    assert isinstance(body['safe_to_bunk'], bool)
    assert body['safe_to_bunk'] is True
    assert 0.0 <= body['probability'] <= 1.0
    assert 'safely bunk' in body['advice'].lower()


def test_predict_high_risk_scenario(client):
    res = client.post(
        '/predict',
        json={
            'attendance_percentage': 45,
            'total_classes': 30,
            'classes_attended': 13,
            'class_importance': 'High',
            'upcoming_test': True,
            'professor_strictness': 'High',
        },
    )
    assert res.status_code == 200
    body = res.get_json()
    assert body['safe_to_bunk'] is False
    assert 0.0 <= body['probability'] <= 1.0


def test_predict_rejects_invalid_json_or_types(client):
    empty_res = client.post('/predict', data='not-json', content_type='application/json')
    assert empty_res.status_code == 400

    bad_type_res = client.post(
        '/predict',
        json={'attendance_percentage': 'invalid-number'},
    )
    assert bad_type_res.status_code == 400


def test_dataset_csv_integrity():
    csv_path = os.path.join(BACKEND_DIR, 'bunk_dataset.csv')
    with open(csv_path, newline='', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        rows = list(reader)
    assert len(rows) > 0
    assert {
        'attendance_percentage',
        'total_classes',
        'classes_attended',
        'importance',
        'upcoming_test',
        'strictness',
        'safe_to_bunk',
    }.issubset(set(rows[0].keys()))
