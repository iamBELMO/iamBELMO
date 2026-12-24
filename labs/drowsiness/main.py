import numpy as np
import time
import threading
import platform
import argparse

LEFT = [33, 160, 158, 133, 153, 144]
RIGHT = [362, 385, 387, 263, 373, 380]


def eye_aspect_ratio(points):
    a = np.linalg.norm(points[1] - points[5])
    b = np.linalg.norm(points[2] - points[4])
    c = np.linalg.norm(points[0] - points[3])
    return (a + b) / (2 * max(c, 1e-6))


def beep():
    if platform.system() == 'Windows':
        import winsound
        winsound.Beep(1800, 450)
    else:
        print('\a', end='', flush=True)


class DrowsinessState:
    def __init__(self, threshold=0.22, seconds=2.0):
        self.threshold = threshold
        self.seconds = seconds
        self.closed_since = None

    def update(self, ear, now):
        if ear is None or ear >= self.threshold:
            self.closed_since = None
            return ('NO FACE' if ear is None else 'EYES OPEN'), 0.0
        if self.closed_since is None:
            self.closed_since = now
        duration = now - self.closed_since
        return ('DROWSINESS ALERT!' if duration >= self.seconds else 'EYES CLOSED'), duration


def main():
    import cv2
    import mediapipe as mp
    parser = argparse.ArgumentParser()
    parser.add_argument('--camera', type=int, default=0)
    parser.add_argument('--threshold', type=float, default=0.22)
    parser.add_argument('--seconds', type=float, default=2.0)
    args = parser.parse_args()
    if not 0 < args.threshold < 1 or args.seconds <= 0:
        parser.error('Use a threshold between 0 and 1 and positive seconds.')
    cap = cv2.VideoCapture(args.camera)
    if not cap.isOpened():
        cap.release()
        raise SystemExit('Cannot open camera. Check permissions or try --camera 1.')
    state = DrowsinessState(args.threshold, args.seconds)
    last_alarm = -float('inf')
    try:
        with mp.solutions.face_mesh.FaceMesh(max_num_faces=1, refine_landmarks=False,
                min_detection_confidence=0.5, min_tracking_confidence=0.5) as mesh:
            while True:
                ok, frame = cap.read()
                if not ok:
                    print('Camera frame unavailable.')
                    break
                frame = cv2.flip(frame, 1)
                h, w = frame.shape[:2]
                result = mesh.process(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
                now = time.monotonic()
                ear = None
                duration = 0.0
                status, color = 'NO FACE', (0, 200, 255)
                if result.multi_face_landmarks:
                    landmarks = result.multi_face_landmarks[0].landmark
                    points = np.array([(p.x*w, p.y*h) for p in landmarks])
                    eyes = [points[LEFT], points[RIGHT]]
                    ear = sum(eye_aspect_ratio(eye) for eye in eyes) / 2
                    for eye in eyes:
                        cv2.polylines(frame, [eye.astype(np.int32)], True, (255, 200, 0), 2)
                status, duration = state.update(ear, now)
                color = {'NO FACE': (0, 200, 255), 'EYES CLOSED': (0, 200, 255),
                         'EYES OPEN': (0, 220, 0), 'DROWSINESS ALERT!': (0, 0, 255)}[status]
                if status == 'DROWSINESS ALERT!' and now - last_alarm >= 1.0:
                    threading.Thread(target=beep, daemon=True).start()
                    last_alarm = now
                cv2.rectangle(frame, (0, 0), (w, 115), (25, 25, 25), -1)
                cv2.putText(frame, status, (12, 32), cv2.FONT_HERSHEY_SIMPLEX, 0.8, color, 2)
                label = 'EAR: --' if ear is None else f'EAR: {ear:.3f}'
                cv2.putText(frame, f'{label} | Closed: {duration:.1f}s', (12, 65), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255,255,255), 1)
                cv2.putText(frame, 'Q: Quit | R: Reset timer', (12, 95), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (200,200,200), 1)
                cv2.imshow('Driver Drowsiness Detection', frame)
                key = cv2.waitKey(1) & 0xff
                if key == ord('q') or key == 27:
                    break
                if key == ord('r'):
                    state.closed_since = None
    finally:
        cap.release()
        cv2.destroyAllWindows()


if __name__ == '__main__':
    main()
