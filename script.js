const videoElement = document.getElementById('video');
const canvasElement = document.getElementById('output');
const canvasCtx = canvasElement.getContext('2d');

// Load MediaPipe Hands
const hands = new Hands({
  locateFile: file => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.5
});

hands.onResults(onResults);

// Set up camera
const camera = new Camera(videoElement, {
  onFrame: async () => {
    await hands.send({ image: videoElement });
  },
  width: 640,
  height: 480
});
camera.start();

function onResults(results) {
  canvasCtx.save();
  canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
  canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    const landmarks = results.multiHandLandmarks[0];
    drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, { color: '#00FF00', lineWidth: 2 });
    drawLandmarks(canvasCtx, landmarks, { color: '#FF0000', lineWidth: 1 });

    // Send landmarks to backend
    sendLandmarksToBackend(landmarks);
  }

  canvasCtx.restore();
}

function sendLandmarksToBackend(landmarks) {
  const flattened = landmarks.flatMap(lm => [lm.x, lm.y]); // 21 points * (x, y) = 42

  fetch("https://hand-sign-backend-1.onrender.com/predict", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ landmarks: flattened })
  })
    .then(res => res.json())
    .then(data => {
      if (data.prediction) {
        console.log(`🖐️ Prediction: ${data.prediction} (${Math.round(data.confidence * 100)}%)`);
        // You can display this on screen as needed
        document.getElementById("prediction").innerText = `Prediction: ${data.prediction}`;
      }
    })
    .catch(err => console.error("Prediction error:", err));
}
