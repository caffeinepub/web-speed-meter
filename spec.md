# Web Speed Meter

## Current State
New project. Empty backend and frontend scaffolding only.

## Requested Changes (Diff)

### Add
- Live webcam feed displayed full-screen in the browser
- Frame-difference motion detection using Canvas API and requestAnimationFrame
- Real-time speed calculation in km/h based on pixel displacement and a calibration scale factor
- Neon-style overlay showing current speed (large, glowing cyan text) on top of the camera feed
- Cyan tracking dot drawn on the detected moving object centroid
- Adjustable scale factor slider for calibration
- Session speed history: every detected speed reading is saved to the backend
- History panel showing past speed readings (timestamp + speed)
- Backend canister stores speed records persistently

### Modify
- Nothing (new project)

### Remove
- Nothing

## Implementation Plan
1. Backend: store speed records (timestamp, speed value). Expose `saveSpeed(speed: Float) -> async ()` and `getHistory() -> async [SpeedRecord]`.
2. Frontend: 
   - Request webcam access via getUserMedia
   - Draw each video frame to a hidden canvas, convert to grayscale, diff against previous frame
   - Detect centroid of motion region (moments-style calculation in JS)
   - Calculate pixel distance per frame interval, multiply by scale factor, convert to km/h
   - Overlay speed text and tracking dot on a visible canvas layered over the video
   - Slider (0.01 - 0.2) to adjust scale factor live
   - Auto-save readings above 1 km/h to backend every second
   - History panel listing past readings fetched from backend
