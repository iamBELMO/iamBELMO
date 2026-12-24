# Driver drowsiness

[All experiments](../) · OpenCV · MediaPipe

Estimate eyelid closure from webcam landmarks. Educational demo only. Never rely on it while driving.



## Run from this folder

```bash
python3 -m pip install -r requirements.txt
python3 test_project.py
python3 main.py
```

---

# Driver Drowsiness Detection
Educational computer vision project. Python 3.11 (64-bit) recommended.

## Windows / VS Code
Open the project folder, then run in the terminal:
```powershell
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe main.py
```
Allow camera access and close other camera applications. Press Q to quit.

## Linux
```bash
python3.11 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python main.py
```
Windows uses winsound; Linux/macOS use the terminal bell, which may be muted.

## How it works
OpenCV captures frames and converts BGR to RGB. MediaPipe Face Mesh estimates facial landmarks. Six points per eye are used to compute EAR = (A+B)/(2C), where A and B are vertical distances and C is horizontal distance. Both eyes are averaged. If EAR stays below 0.22 for two seconds, an alert appears. Opening the eyes or losing face tracking resets the timer. These values are adjustable, not universal clinical thresholds.

## Calibration
Run `main.py --threshold 0.20 --seconds 2.0` using the virtual environment Python. Observe open and closed EAR values and choose a threshold between them. Use `--camera 1` for another camera.

## Demo checklist (stationary, indoors)
1. Open eyes: EYES OPEN.
2. Blink briefly: no sustained alarm.
3. Close eyes for over two seconds: red alert and sound on Windows.
4. Open eyes: reset.
5. Move out of view: NO FACE, reset.

## Limitations
This is a classroom prototype, not a validated driving safety device. Eye closure is only a proxy for drowsiness. Lighting, glasses, head pose and tracking errors affect results. Do not test while driving. No face images are saved.
