
import base64
import time
import random
from typing import Dict, Any, List, Optional
import numpy as np

# Try importing ML dependencies. If they fail (e.g. Python 3.14), use Mock mode.
try:
    import cv2
    import mediapipe as mp
    ML_AVAILABLE = True
except ImportError:
    ML_AVAILABLE = False
    print("WARNING: MediaPipe/OpenCV not available (likely Python version mismatch). Using MOCK engine.")

class RealSmartSessionAnalyzer:
    def __init__(self):
        self.mp_face_mesh = mp.solutions.face_mesh
        self.face_mesh = self.mp_face_mesh.FaceMesh(
            max_num_faces=2,
            refine_landmarks=True,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5
        )
        # Landmarks indices (MediaPipe 468/478 model)
        # Left Eye
        self.LEFT_EYE = [362, 385, 387, 263, 373, 380]
        # Right Eye
        self.RIGHT_EYE = [33, 160, 158, 133, 153, 144]
        # Irises
        self.LEFT_IRIS = [468, 469, 470, 471, 472]
        self.RIGHT_IRIS = [473, 474, 475, 476, 477]
        # Eyebrows (Inner points)
        self.LEFT_EYEBROW_INNER = 107  # approx
        self.RIGHT_EYEBROW_INNER = 336 # approx
        # State tracking for gaze
        self.looking_away_start_time = None

    def _decode_image(self, base64_string: str) -> Optional[np.ndarray]:
        try:
            if "base64," in base64_string:
                base64_string = base64_string.split("base64,")[1]
            img_bytes = base64.b64decode(base64_string)
            nparr = np.frombuffer(img_bytes, np.uint8)
            return cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        except Exception:
            return None

    def _euclidean_distance(self, p1, p2):
        return np.sqrt((p1.x - p2.x)**2 + (p1.y - p2.y)**2)

    def _is_looking_away(self, mesh_points, image_shape):
        h, w, _ = image_shape
        face_2d = []
        face_3d = []
        
        points_idx = [1, 152, 263, 33, 291, 61]
        
        for idx in points_idx:
            lm = mesh_points.landmark[idx]
            x, y = int(lm.x * w), int(lm.y * h)
            face_2d.append([x, y])
            face_3d.append([x, y, lm.z])
            
        face_2d = np.array(face_2d, dtype=np.float64)
        face_3d = np.array(face_3d, dtype=np.float64)

        focal_length = 1 * w
        cam_matrix = np.array([[focal_length, 0, w / 2],
                               [0, focal_length, h / 2],
                               [0, 0, 1]])
        dist_matrix = np.zeros((4, 1), dtype=np.float64)

        success, rot_vec, _ = cv2.solvePnP(face_3d, face_2d, cam_matrix, dist_matrix)
        
        if not success:
            return False, 0, 0

        rmat, _ = cv2.Rodrigues(rot_vec)
        angles, _, _, _, _, _, _ = cv2.RQDecomp3x3(rmat)

        x = angles[0] * 360 # Pitch
        y = angles[1] * 360 # Yaw
        
        if y < -20 or y > 20 or x < -15 or x > 25:
            return True, x, y
        return False, x, y

    def _detect_confusion(self, mesh_points, head_roll_angle):
        left_brow = mesh_points.landmark[self.LEFT_EYEBROW_INNER]
        right_brow = mesh_points.landmark[self.RIGHT_EYEBROW_INNER]
        
        left_eye_outer = mesh_points.landmark[33]
        right_eye_outer = mesh_points.landmark[263]
        
        face_width = self._euclidean_distance(left_eye_outer, right_eye_outer)
        if face_width == 0: return 0.0
        
        brow_dist = self._euclidean_distance(left_brow, right_brow)
        normalized_brow_dist = brow_dist / face_width
        
        # Check Smile
        left_mouth = mesh_points.landmark[61]
        right_mouth = mesh_points.landmark[291]
        mouth_width = self._euclidean_distance(left_mouth, right_mouth) / face_width
        is_smiling = mouth_width > 0.55 
        
        is_furrowed = normalized_brow_dist < 0.28 
        is_tilted = abs(head_roll_angle) > 10
        
        if is_furrowed and not is_smiling:
             if is_tilted: return 0.9 
             return 0.7 
        if is_tilted and not is_smiling: return 0.4
        return 0.0

    def process_frame(self, base64_image: str) -> Dict[str, Any]:
        image = self._decode_image(base64_image)
        if image is None: return {"error": "Invalid image"}

        results = self.face_mesh.process(cv2.cvtColor(image, cv2.COLOR_BGR2RGB))

        if not results.multi_face_landmarks:
            return {"status": "No Face Detected", "face_count": 0, "confusion_level": 0, "state": "Proctor Alert"}
            
        if len(results.multi_face_landmarks) > 1:
            return {"status": "Multiple Faces", "face_count": len(results.multi_face_landmarks), "confusion_level": 0, "state": "Proctor Alert"}

        face_landmarks = results.multi_face_landmarks[0]
        looking_away, pitch, yaw = self._is_looking_away(face_landmarks, image.shape)
        
        if looking_away:
            if self.looking_away_start_time is None: self.looking_away_start_time = time.time()
        else:
            self.looking_away_start_time = None
            
        proctor_alert = self.looking_away_start_time and (time.time() - self.looking_away_start_time > 4.0)

        left_eye_y = face_landmarks.landmark[33].y
        right_eye_y = face_landmarks.landmark[263].y
        roll = (left_eye_y - right_eye_y) * 100 
        
        confusion_score = self._detect_confusion(face_landmarks, roll)
        
        state = "Focused"
        if proctor_alert: state = "Proctor Alert: Looking Away"
        elif confusion_score > 0.6: state = "Confused"
             
        return {
            "status": "Active",
            "face_count": 1,
            "confusion_level": confusion_score,
            "state": state,
            "debug": {"pitch": pitch, "yaw": yaw}
        }

class MockSmartSessionAnalyzer:
    def __init__(self):
        print("Initialized MOCK Analyzer")
        self.start_time = time.time()

    def process_frame(self, base64_image: str) -> Dict[str, Any]:
        # Simulate varying states based on time
        t = time.time() % 20 # 20s cycle
        
        confusion = 0.0
        state = "Focused"
        
        if t < 10:
            state = "Focused"
            confusion = 0.05
        elif t < 15:
            state = "Confused"
            confusion = 0.85
        else:
            state = "Proctor Alert: Looking Away"
            confusion = 0.1
            
        return {
             "status": "Active (Mock)",
             "face_count": 1,
             "confusion_level": confusion,
             "state": state,
             "debug": {"pitch": 0, "yaw": 0}
        }

if ML_AVAILABLE:
    SmartSessionAnalyzer = RealSmartSessionAnalyzer
else:
    SmartSessionAnalyzer = MockSmartSessionAnalyzer
