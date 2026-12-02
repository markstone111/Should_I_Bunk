import os
from flask import Flask, request, jsonify
import joblib
import numpy as np

app = Flask(__name__)

# Resolve model path reliably regardless of current working directory (root or backend/)
_MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bunk_predictor.pkl')
model = joblib.load(_MODEL_PATH)

# Mappings for categorical values (should match training)
importance_map = {'Low': 0, 'Medium': 1, 'High': 2}
strictness_map = {'Low': 0, 'Medium': 1, 'High': 2}


@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'model_loaded': model is not None}), 200


@app.route('/predict', methods=['POST'])
def predict():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid or missing JSON payload'}), 400

    try:
        attendance_percentage = float(data.get('attendance_percentage', 0))
        total_classes = float(data.get('total_classes', 0))
        classes_attended = float(data.get('classes_attended', 0))
    except (TypeError, ValueError):
        return jsonify({'error': 'Numeric attendance fields must be valid numbers'}), 400

    class_importance = importance_map.get(data.get('class_importance', 'Medium'), 1)
    upcoming_test = 1 if data.get('upcoming_test', False) else 0
    professor_strictness = strictness_map.get(data.get('professor_strictness', 'Medium'), 1)

    features = np.array([[
        attendance_percentage,
        total_classes,
        classes_attended,
        class_importance,
        upcoming_test,
        professor_strictness,
    ]])

    prediction = model.predict(features)[0]
    probability = model.predict_proba(features)[0][1]

    advice = (
        "You can safely bunk this class."
        if prediction == 1
        else "Better attend this class to be safe."
    )

    return jsonify({
        'safe_to_bunk': bool(prediction),
        'probability': float(probability),
        'advice': advice,
    })
