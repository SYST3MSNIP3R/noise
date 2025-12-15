from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import librosa
import joblib
from tensorflow.keras.models import load_model

app = Flask(__name__)
CORS(app)

# Load model and scaler
model = load_model("model.keras")
scaler = joblib.load("scaler.save")

def preprocess(file_path):
    y, sr = librosa.load(file_path, sr=16000)
    y = librosa.to_mono(y)
    y, _ = librosa.effects.trim(y)

    mfcc = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=40)
    mfcc_mean = np.mean(mfcc.T, axis=0)

    mfcc_scaled = scaler.transform(mfcc_mean.reshape(1, -1))
    mfcc_scaled = mfcc_scaled.reshape((1, 1, 40))
    return mfcc_scaled

@app.route("/predict", methods=["POST"])
def predict():
    print("Request received")

    if "file" not in request.files:
        print("No file in request")
        return jsonify({"result": "No file received"})

    audio = request.files["file"]
    print("File name:", audio.filename)

    audio.save("temp.wav")
    print("File saved as temp.wav")

    X = preprocess("temp.wav")
    print("Preprocessed shape:", X.shape)

    pred = model.predict(X)
    print("Prediction:", pred)

    label = int(np.argmax(pred, axis=1)[0])
    result = "Violation" if label == 1 else "Non-violation"

    return jsonify({"result": result})

if __name__ == "__main__":
    app.run(debug=True)

