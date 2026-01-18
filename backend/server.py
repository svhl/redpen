from flask import Flask, request, jsonify
from flask_cors import CORS
import onnxruntime as ort
import numpy as np

# If below theshold, will be classified as "other"
CONFIDENCE_THRESHOLD = 0.53

labels = ["politics", "entertainment", "news"]

session = ort.InferenceSession("text_classifier.onnx", providers=["CPUExecutionProvider"])
input_name = session.get_inputs()[0].name
label_output_name = session.get_outputs()[0].name
prob_output_name = session.get_outputs()[1].name

def predict_category(text):
	input_data = np.array([[text]], dtype=object)
	label_out, prob_out = session.run([label_output_name, prob_output_name], {input_name: input_data})

	predicted_label = label_out[0]
	prob_dict = prob_out[0]

	max_prob = max(prob_dict.values())
	if max_prob < CONFIDENCE_THRESHOLD:
		predicted_label = "other"

	return predicted_label, max_prob

app = Flask(__name__)
CORS(app)

@app.route("/predict", methods=["POST"])
def predict():
	data = request.get_json()

	text = data.get("text") if data else None

	if not text:
		return jsonify({"error": "No text provided"}), 400

	try:
		category, confidence = predict_category(text)
		print(f'Text: "{text}" -> Predicted: {category}, Confidence: {confidence:.4f}')
		return jsonify({"category": category, "confidence": confidence})
	except Exception as e:
		print("ONNX inference failed:", e)
		return jsonify({"error": "ONNX inference failed"}), 500

if __name__ == "__main__":
	app.run(host="0.0.0.0", port=5937)
