import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-webgl';
import '@tensorflow/tfjs-converter';
import * as handPoseDetection from '@tensorflow-models/hand-pose-detection';
import { 
  Camera, 
  CameraOff, 
  Hand, 
  Minimize2, 
  Maximize2, 
  Sparkles, 
  Split, 
  RotateCw, 
  Layers, 
  AlertCircle, 
  Check, 
  Info,
  Play,
  Pause,
  Sliders,
  RefreshCw
} from 'lucide-react';

interface GestureControllerProps {
  onSliceChange?: (floor: number | null) => void;
  onPinchExplode?: (exploded: boolean) => void;
  onRotateY?: (deltaTheta: number) => void;
  currentFloorSlice?: number | null;
  isExploded?: boolean;
}

// MediaPipe 21 Hand Landmarks Skeleton Connections
const HAND_CONNECTIONS: [number, number][] = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index finger
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle finger
  [0, 9], [9, 10], [10, 11], [11, 12],
  // Ring finger
  [0, 13], [13, 14], [14, 15], [15, 16],
  // Pinky
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palm base knuckles
  [5, 9], [9, 13], [13, 17]
];

// Available Building Floor Levels: -2 to 10
const FLOOR_LEVELS = [-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export const GestureController: React.FC<GestureControllerProps> = ({
  onSliceChange,
  onPinchExplode,
  onRotateY,
  currentFloorSlice,
  isExploded,
}) => {
  const [isActive, setIsActive] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [isVirtualMode, setIsVirtualMode] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [backendType, setBackendType] = useState<string>('Initializing');

  // Live HUD Status State
  const [rightHandStatus, setRightHandStatus] = useState<{ detected: boolean; direction: 'left' | 'right' | 'neutral'; delta: number }>({
    detected: false,
    direction: 'neutral',
    delta: 0,
  });
  const [leftHandStatus, setLeftHandStatus] = useState<{ detected: boolean; floor: number | null }>({
    detected: false,
    floor: null,
  });
  const [pinchStatus, setPinchStatus] = useState<{ isPinching: boolean; distance: number }>({
    isPinching: false,
    distance: 100,
  });
  const [fps, setFps] = useState<number>(0);

  // DOM References
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<handPoseDetection.HandDetector | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  // State trackers across frames
  const prevRightHandXRef = useRef<number | null>(null);
  const prevPinchStateRef = useRef<boolean>(false);
  const prevFloorRef = useRef<number | null>(null);
  const floorChangeCooldownRef = useRef<number>(0);
  const virtualSimulationTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize MediaPipe detector and Camera
  const startGestureTracking = async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      // 1. Initialize TensorFlow WebGL backend
      try {
        await tf.setBackend('webgl');
        await tf.ready();
      } catch (tfErr) {
        console.warn('[GestureController] WebGL init warning, using CPU fallback:', tfErr);
      }

      // 2. Initialize Hand Pose Detector with progressive fallbacks
      let detector: handPoseDetection.HandDetector | null = null;
      
      try {
        // Try MediaPipe runtime first
        detector = await handPoseDetection.createDetector(
          handPoseDetection.SupportedModels.MediaPipeHands,
          {
            runtime: 'mediapipe',
            solutionPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240',
            modelType: 'full',
            maxHands: 2,
          }
        );
        setBackendType('MediaPipe WebGL');
      } catch (mpErr) {
        console.warn('[GestureController] MediaPipe CDN load failed, falling back to TFJS runtime:', mpErr);
        try {
          // Fallback to TFJS runtime
          detector = await handPoseDetection.createDetector(
            handPoseDetection.SupportedModels.MediaPipeHands,
            {
              runtime: 'tfjs',
              modelType: 'full',
              maxHands: 2,
            }
          );
          setBackendType('TFJS Backend');
        } catch (tfjsErr) {
          console.warn('[GestureController] TFJS runtime creation failed:', tfjsErr);
        }
      }

      detectorRef.current = detector;

      // 3. Request User Webcam Stream
      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 320, max: 640 },
            height: { ideal: 240, max: 480 },
            facingMode: 'user',
          },
          audio: false,
        });
      } catch (camErr: any) {
        console.warn('[GestureController] Camera access unavailable:', camErr);
        setErrorMessage(
          'Webcam access unavailable or permission denied. Starting in Virtual Gesture Simulator mode.'
        );
        setIsVirtualMode(true);
        setIsActive(true);
        setIsLoading(false);
        setBackendType('Virtual Simulator');
        return;
      }

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('autoplay', 'true');
        videoRef.current.setAttribute('muted', 'true');
        videoRef.current.setAttribute('playsinline', 'true');

        await new Promise<void>((resolve) => {
          if (!videoRef.current) return resolve();
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play()
              .then(() => resolve())
              .catch((e) => {
                console.warn('Video play caught:', e);
                resolve();
              });
          };
          // Timeout safety
          setTimeout(resolve, 1500);
        });
      }

      setIsActive(true);
      setIsLoading(false);
    } catch (err: any) {
      console.error('[GestureController] Initialization failed:', err);
      setErrorMessage(
        'Switching to Interactive Virtual Gesture Simulator.'
      );
      setIsVirtualMode(true);
      setIsActive(true);
      setIsLoading(false);
      setBackendType('Virtual Simulator');
    }
  };

  // Stop Tracking & Clean up resources
  const stopGestureTracking = useCallback(() => {
    if (animFrameIdRef.current) {
      cancelAnimationFrame(animFrameIdRef.current);
      animFrameIdRef.current = null;
    }

    if (virtualSimulationTimerRef.current) {
      clearInterval(virtualSimulationTimerRef.current);
      virtualSimulationTimerRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    if (detectorRef.current) {
      try {
        detectorRef.current.dispose();
      } catch (e) {
        // Safe fallback
      }
      detectorRef.current = null;
    }

    prevRightHandXRef.current = null;
    prevPinchStateRef.current = false;
    prevFloorRef.current = null;

    setIsActive(false);
    setIsLoading(false);
    setIsVirtualMode(false);
    setRightHandStatus({ detected: false, direction: 'neutral', delta: 0 });
    setLeftHandStatus({ detected: false, floor: null });
    setPinchStatus({ isPinching: false, distance: 100 });
  }, []);

  // Toggle Tracking on button click
  const handleToggle = () => {
    if (isActive || isLoading) {
      stopGestureTracking();
    } else {
      startGestureTracking();
    }
  };

  // Virtual Gestures manual triggering (Interactive touch/click controls in HUD)
  const triggerVirtualOrbit = (direction: 'left' | 'right') => {
    const delta = direction === 'right' ? 0.08 : -0.08;
    window.dispatchEvent(
      new CustomEvent('gesture-rotate-y', { detail: { deltaTheta: delta } })
    );
    onRotateY?.(delta);
    setRightHandStatus({
      detected: true,
      direction,
      delta,
    });
    setTimeout(() => {
      setRightHandStatus(prev => ({ ...prev, direction: 'neutral', delta: 0 }));
    }, 400);
  };

  const triggerVirtualFloor = (floor: number) => {
    onSliceChange?.(floor);
    setLeftHandStatus({
      detected: true,
      floor,
    });
  };

  const triggerVirtualPinch = (pinch: boolean) => {
    onPinchExplode?.(pinch);
    setPinchStatus({
      isPinching: pinch,
      distance: pinch ? 20 : 80,
    });
  };

  // Main Detection & Rendering Loop
  useEffect(() => {
    if (!isActive) return;

    let isRunning = true;
    let frameCounter = 0;
    let fpsTimer = performance.now();

    const processVideoFrame = async () => {
      if (!isRunning) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const detector = detectorRef.current;

      if (canvas) {
        const videoWidth = video?.videoWidth || 320;
        const videoHeight = video?.videoHeight || 240;

        if (canvas.width !== videoWidth || canvas.height !== videoHeight) {
          canvas.width = videoWidth;
          canvas.height = videoHeight;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Clear canvas
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Measure FPS
          frameCounter++;
          if (performance.now() - fpsTimer >= 1000) {
            setFps(frameCounter);
            frameCounter = 0;
            fpsTimer = performance.now();
          }

          // 1. Draw Mirrored Live Video Feed onto Canvas
          if (video && video.readyState >= 2 && !isVirtualMode) {
            ctx.save();
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            // Add subtle high-tech cybernetic overlay
            ctx.fillStyle = 'rgba(7, 11, 20, 0.4)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.restore();
          } else {
            // Virtual / Simulator background grid
            ctx.fillStyle = '#0a0f1d';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Draw cybernetic grid
            ctx.strokeStyle = 'rgba(6, 182, 212, 0.15)';
            ctx.lineWidth = 1;
            for (let x = 0; x < canvas.width; x += 30) {
              ctx.beginPath();
              ctx.moveTo(x, 0);
              ctx.lineTo(x, canvas.height);
              ctx.stroke();
            }
            for (let y = 0; y < canvas.height; y += 30) {
              ctx.beginPath();
              ctx.moveTo(0, y);
              ctx.lineTo(canvas.width, y);
              ctx.stroke();
            }
          }

          // Draw center dividing boundary guideline
          ctx.strokeStyle = 'rgba(6, 182, 212, 0.3)';
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(canvas.width / 2, 0);
          ctx.lineTo(canvas.width / 2, canvas.height);
          ctx.stroke();
          ctx.setLineDash([]);

          // 2. Perform AI Hand Pose Estimation if detector and video available
          if (detector && video && video.readyState >= 2 && !isVirtualMode) {
            try {
              const hands = await detector.estimateHands(video, {
                flipHorizontal: false,
              });

              let detectedRightHand = false;
              let detectedLeftHand = false;
              let currentPinchDetected = false;
              let minPinchDist = 999;

              hands.forEach((hand) => {
                const keypoints = hand.keypoints;
                if (!keypoints || keypoints.length < 21) return;

                // Mirrored coordinates for canvas rendering
                const mirroredKeypoints = keypoints.map(kp => ({
                  x: canvas.width - kp.x,
                  y: kp.y,
                  name: kp.name,
                }));

                const wrist = mirroredKeypoints[0];
                // In mirrored view: user's physical right hand is on right side of screen (X > width/2)
                const isScreenRightSide = wrist.x > canvas.width * 0.45;
                const isRightHand = hand.handedness === 'Right' || isScreenRightSide;
                const isLeftHand = !isRightHand;

                const handColor = isRightHand ? '#06b6d4' : '#a855f7'; // Cyan for Orbit (Right), Purple for Slicer (Left)

                // 1. Draw Skeleton Connections
                ctx.lineWidth = 2.5;
                ctx.strokeStyle = handColor;
                HAND_CONNECTIONS.forEach(([startIdx, endIdx]) => {
                  const p1 = mirroredKeypoints[startIdx];
                  const p2 = mirroredKeypoints[endIdx];
                  if (p1 && p2) {
                    ctx.beginPath();
                    ctx.moveTo(p1.x, p1.y);
                    ctx.lineTo(p2.x, p2.y);
                    ctx.stroke();
                  }
                });

                // 2. Draw Landmark Keypoints
                mirroredKeypoints.forEach((kp, idx) => {
                  ctx.beginPath();
                  const radius = (idx === 4 || idx === 8 || idx === 0) ? 5 : 3;
                  ctx.arc(kp.x, kp.y, radius, 0, 2 * Math.PI);
                  ctx.fillStyle = (idx === 4 || idx === 8) ? '#f59e0b' : handColor;
                  ctx.fill();
                  ctx.strokeStyle = '#ffffff';
                  ctx.lineWidth = 1;
                  ctx.stroke();
                });

                // 3. Pinch Detection (Thumb Tip #4 to Index Tip #8 Distance)
                const thumbTip = mirroredKeypoints[4];
                const indexTip = mirroredKeypoints[8];
                if (thumbTip && indexTip) {
                  const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
                  if (pinchDist < minPinchDist) {
                    minPinchDist = pinchDist;
                  }

                  // Draw line between thumb and index
                  ctx.beginPath();
                  ctx.moveTo(thumbTip.x, thumbTip.y);
                  ctx.lineTo(indexTip.x, indexTip.y);
                  const isThisHandPinching = pinchDist < 38;
                  ctx.strokeStyle = isThisHandPinching ? '#ef4444' : 'rgba(245, 158, 11, 0.8)';
                  ctx.lineWidth = isThisHandPinching ? 3.5 : 1.5;
                  ctx.stroke();

                  if (isThisHandPinching) {
                    currentPinchDetected = true;
                    // Draw neon pinch ripple
                    ctx.beginPath();
                    ctx.arc((thumbTip.x + indexTip.x) / 2, (thumbTip.y + indexTip.y) / 2, 10, 0, 2 * Math.PI);
                    ctx.fillStyle = 'rgba(239, 68, 68, 0.6)';
                    ctx.fill();
                  }
                }

                // 4. Gesture Mapping: Right Hand -> Orbit Rotation (X Axis)
                if (isRightHand) {
                  detectedRightHand = true;
                  const currentX = wrist.x;

                  // Center relative offset (-1 to +1)
                  const centerNormalized = (currentX - (canvas.width * 0.75)) / (canvas.width * 0.25);
                  let deltaTheta = 0;
                  let dir: 'left' | 'right' | 'neutral' = 'neutral';

                  if (Math.abs(centerNormalized) > 0.15) {
                    deltaTheta = centerNormalized * 0.035;
                    dir = centerNormalized > 0 ? 'right' : 'left';

                    // Dispatch custom event for 3D canvas
                    window.dispatchEvent(
                      new CustomEvent('gesture-rotate-y', {
                        detail: { deltaTheta },
                      })
                    );
                    onRotateY?.(deltaTheta);
                  }

                  setRightHandStatus({
                    detected: true,
                    direction: dir,
                    delta: Number(deltaTheta.toFixed(3)),
                  });

                  prevRightHandXRef.current = currentX;
                }

                // 5. Gesture Mapping: Left Hand -> Vertical Floor Slicer (Y Axis)
                if (isLeftHand) {
                  detectedLeftHand = true;
                  const wristY = wrist.y;
                  const normY = wristY / canvas.height; // 0.0 top, 1.0 bottom

                  // Higher hand (low normY) -> Top Floor (10); Lower hand (high normY) -> Basements (-2)
                  const clamped = Math.max(0.12, Math.min(0.88, normY));
                  const factor = 1 - (clamped - 0.12) / (0.88 - 0.12); // 1.0 at top, 0.0 at bottom

                  const floorIndex = Math.round(factor * (FLOOR_LEVELS.length - 1));
                  const selectedFloor = FLOOR_LEVELS[floorIndex];

                  const now = performance.now();
                  if (
                    selectedFloor !== prevFloorRef.current && 
                    now - floorChangeCooldownRef.current > 100
                  ) {
                    prevFloorRef.current = selectedFloor;
                    floorChangeCooldownRef.current = now;
                    onSliceChange?.(selectedFloor);
                  }

                  setLeftHandStatus({
                    detected: true,
                    floor: selectedFloor,
                  });

                  // Draw horizontal floor indicator line on left side
                  ctx.beginPath();
                  ctx.moveTo(0, wristY);
                  ctx.lineTo(canvas.width / 2, wristY);
                  ctx.strokeStyle = '#a855f7';
                  ctx.lineWidth = 2;
                  ctx.stroke();

                  ctx.fillStyle = '#a855f7';
                  ctx.font = 'bold 12px monospace';
                  ctx.fillText(`Floor: ${selectedFloor >= 0 ? `${selectedFloor}F` : `B${Math.abs(selectedFloor)}`}`, 8, wristY - 6);
                }
              });

              // Update Pinch / Explode State
              const isPinchingNow = currentPinchDetected || minPinchDist < 38;
              setPinchStatus({
                isPinching: isPinchingNow,
                distance: Math.round(minPinchDist === 999 ? 100 : minPinchDist),
              });

              if (isPinchingNow !== prevPinchStateRef.current) {
                prevPinchStateRef.current = isPinchingNow;
                onPinchExplode?.(isPinchingNow);
              }

              if (!detectedRightHand) {
                setRightHandStatus((prev) => ({ ...prev, detected: false, direction: 'neutral', delta: 0 }));
                prevRightHandXRef.current = null;
              }
              if (!detectedLeftHand) {
                setLeftHandStatus((prev) => ({ ...prev, detected: false }));
              }
            } catch (err) {
              console.error('[GestureController] Estimation error in frame:', err);
            }
          }
        }
      }

      if (isRunning) {
        animFrameIdRef.current = requestAnimationFrame(processVideoFrame);
      }
    };

    animFrameIdRef.current = requestAnimationFrame(processVideoFrame);

    return () => {
      isRunning = false;
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [isActive, isVirtualMode, onSliceChange, onPinchExplode, onRotateY]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      stopGestureTracking();
    };
  }, [stopGestureTracking]);

  return (
    <div 
      id="ai-gesture-hud-container"
      className="fixed bottom-10 right-4 z-40 flex flex-col items-end pointer-events-none"
    >
      {/* Invisible Active Video (Kept strictly outside screen, not display:none to maintain WebGL frame decoding) */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        style={{
          position: 'fixed',
          top: '-9999px',
          left: '-9999px',
          width: '320px',
          height: '240px',
          opacity: 0,
          pointerEvents: 'none',
          zIndex: -1,
        }}
      />

      {/* Floating HUD Card */}
      {isActive && (
        <div 
          id="ai-gesture-hud-window"
          className="pointer-events-auto mb-2 w-80 bg-slate-950/95 backdrop-blur-2xl border border-cyan-500/40 rounded-2xl shadow-2xl overflow-hidden text-white transition-all duration-200"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-3 py-2 bg-gradient-to-r from-slate-900 via-slate-900 to-cyan-950/60 border-b border-white/10">
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
              </span>
              <span className="text-xs font-mono font-bold tracking-wider text-cyan-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-cyan-400" />
                AI GESTURE HUD
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono text-cyan-400/80 bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-500/30">
                {backendType}
              </span>
              <span className="text-[10px] font-mono text-white/50 bg-black/40 px-1.5 py-0.5 rounded">
                {fps} FPS
              </span>
              <button
                id="btn-minimize-gesture-hud"
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1 text-white/60 hover:text-white rounded hover:bg-white/10 transition"
                title={isMinimized ? "Expand HUD" : "Minimize HUD"}
              >
                {isMinimized ? <Maximize2 className="w-3 h-3" /> : <Minimize2 className="w-3 h-3" />}
              </button>
            </div>
          </div>

          {!isMinimized && (
            <div className="p-2.5 flex flex-col gap-2">
              {/* Mirrored Webcam & Skeleton Canvas */}
              <div className="relative w-full aspect-[4/3] bg-black/80 rounded-xl overflow-hidden border border-white/15 shadow-inner flex items-center justify-center">
                {/* Mirror Canvas Output */}
                <canvas
                  ref={canvasRef}
                  className="w-full h-full object-cover"
                />

                {/* Guide Labels Overlay */}
                <div className="absolute top-1.5 left-2 text-[10px] font-mono text-purple-300 bg-black/70 px-1.5 py-0.5 rounded backdrop-blur-sm border border-purple-500/40">
                  Left Hand: Slicer (Y)
                </div>
                <div className="absolute top-1.5 right-2 text-[10px] font-mono text-cyan-300 bg-black/70 px-1.5 py-0.5 rounded backdrop-blur-sm border border-cyan-500/40">
                  Right Hand: Orbit (X)
                </div>

                {/* No Hands Detected Notice */}
                {!rightHandStatus.detected && !leftHandStatus.detected && !isVirtualMode && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-[2px] pointer-events-none p-4 text-center">
                    <Hand className="w-8 h-8 text-cyan-400/80 animate-pulse mb-1" />
                    <p className="text-[11px] font-mono text-white/90 font-bold">Raise Hands to Camera</p>
                    <p className="text-[9px] font-mono text-white/50 mt-0.5">Left = Floor Slicer • Right = 3D Orbit • Pinch = Explode</p>
                  </div>
                )}
              </div>

              {/* Status Badges Matrix */}
              <div className="grid grid-cols-3 gap-1.5 text-center">
                {/* Left Hand: Slicer */}
                <div className={`p-1.5 rounded-lg border text-[10px] font-mono flex flex-col items-center justify-center transition-all ${
                  leftHandStatus.detected 
                    ? 'bg-purple-500/25 border-purple-500/60 text-purple-200 shadow-sm' 
                    : 'bg-white/5 border-white/10 text-white/40'
                }`}>
                  <div className="flex items-center gap-1 font-bold">
                    <Layers className="w-3 h-3" />
                    <span>L: Slicer</span>
                  </div>
                  <span className="font-bold text-white text-xs mt-0.5">
                    {leftHandStatus.detected && leftHandStatus.floor !== null 
                      ? (leftHandStatus.floor >= 0 ? `${leftHandStatus.floor}F` : `B${Math.abs(leftHandStatus.floor)}`)
                      : currentFloorSlice !== null && currentFloorSlice !== undefined
                      ? (currentFloorSlice >= 0 ? `${currentFloorSlice}F` : `B${Math.abs(currentFloorSlice)}`)
                      : 'ALL'}
                  </span>
                </div>

                {/* Right Hand: Orbit */}
                <div className={`p-1.5 rounded-lg border text-[10px] font-mono flex flex-col items-center justify-center transition-all ${
                  rightHandStatus.detected 
                    ? 'bg-cyan-500/25 border-cyan-500/60 text-cyan-200 shadow-sm' 
                    : 'bg-white/5 border-white/10 text-white/40'
                }`}>
                  <div className="flex items-center gap-1 font-bold">
                    <RotateCw className="w-3 h-3" />
                    <span>R: Orbit</span>
                  </div>
                  <span className="font-bold text-white text-xs mt-0.5">
                    {rightHandStatus.detected 
                      ? (rightHandStatus.direction === 'right' ? '→ Rotate R' : rightHandStatus.direction === 'left' ? '← Rotate L' : 'Hold Zone')
                      : 'Ready'}
                  </span>
                </div>

                {/* Pinch: Explode */}
                <div className={`p-1.5 rounded-lg border text-[10px] font-mono flex flex-col items-center justify-center transition-all ${
                  pinchStatus.isPinching || isExploded
                    ? 'bg-red-500/30 border-red-500/70 text-red-200 animate-pulse shadow-sm' 
                    : 'bg-white/5 border-white/10 text-white/40'
                }`}>
                  <div className="flex items-center gap-1 font-bold">
                    <Split className="w-3 h-3" />
                    <span>Pinch</span>
                  </div>
                  <span className={`font-bold text-xs mt-0.5 ${(pinchStatus.isPinching || isExploded) ? 'text-red-400' : 'text-white/60'}`}>
                    {(pinchStatus.isPinching || isExploded) ? 'EXPLODED' : `${pinchStatus.distance}px`}
                  </span>
                </div>
              </div>

              {/* 1-Click Virtual Gesture Simulation & Quick Controls */}
              <div className="bg-white/5 rounded-xl p-2 border border-white/10 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[10px] font-mono font-bold text-white/80">
                  <span className="flex items-center gap-1 text-cyan-400">
                    <Sliders className="w-3 h-3" />
                    Quick Virtual Gesture Test
                  </span>
                  <button
                    onClick={() => setIsVirtualMode(!isVirtualMode)}
                    className="text-[9px] text-cyan-300 hover:underline"
                  >
                    {isVirtualMode ? 'Enable Camera' : 'Simulator Mode'}
                  </button>
                </div>

                {/* Quick Action Buttons */}
                <div className="grid grid-cols-4 gap-1">
                  <button
                    onClick={() => triggerVirtualOrbit('left')}
                    className="px-1.5 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded text-[10px] font-mono border border-cyan-500/30 transition active:scale-95 flex items-center justify-center gap-1"
                    title="Orbit 3D Building Left"
                  >
                    <span>↺ Orbit L</span>
                  </button>
                  <button
                    onClick={() => triggerVirtualOrbit('right')}
                    className="px-1.5 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded text-[10px] font-mono border border-cyan-500/30 transition active:scale-95 flex items-center justify-center gap-1"
                    title="Orbit 3D Building Right"
                  >
                    <span>↻ Orbit R</span>
                  </button>
                  <button
                    onClick={() => triggerVirtualFloor(4)}
                    className="px-1.5 py-1 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 rounded text-[10px] font-mono border border-purple-500/30 transition active:scale-95 flex items-center justify-center"
                    title="Slice Floor 4"
                  >
                    <span>Floor 4</span>
                  </button>
                  <button
                    onClick={() => triggerVirtualPinch(!isExploded)}
                    className={`px-1.5 py-1 rounded text-[10px] font-mono border transition active:scale-95 flex items-center justify-center ${
                      isExploded 
                        ? 'bg-red-500/30 text-red-300 border-red-500/50' 
                        : 'bg-white/10 text-white/80 border-white/15 hover:bg-white/20'
                    }`}
                    title="Toggle Explode View"
                  >
                    <span>{isExploded ? 'Fold' : 'Pinch'}</span>
                  </button>
                </div>
              </div>

              {/* Instructions Guide */}
              <div className="bg-cyan-950/30 rounded-lg p-1.5 text-[9px] font-mono text-cyan-200/80 flex items-center gap-1.5 border border-cyan-500/20">
                <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>Move Right hand left/right to orbit • Left hand up/down to slice • Pinch tips to explode</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Error / Fallback Notification */}
      {errorMessage && (
        <div className="pointer-events-auto mb-2 p-2.5 bg-slate-900/95 border border-cyan-500/40 rounded-xl text-cyan-200 text-xs font-mono max-w-xs flex items-start gap-2 shadow-2xl backdrop-blur-md">
          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p>{errorMessage}</p>
            <button
              onClick={() => setErrorMessage(null)}
              className="mt-1 text-[10px] underline text-cyan-300 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Toggle Button in Bottom Right */}
      <button
        id="btn-toggle-ai-gestures"
        onClick={handleToggle}
        disabled={isLoading}
        className={`pointer-events-auto px-3.5 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition shadow-2xl active:scale-95 border backdrop-blur-md ${
          isActive
            ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-cyan-500/40 hover:bg-cyan-400'
            : isLoading
            ? 'bg-slate-800/90 text-cyan-300 border-cyan-500/30 cursor-wait'
            : 'bg-slate-900/90 text-white/90 hover:text-white hover:bg-slate-800 border-cyan-500/30 shadow-lg'
        }`}
      >
        {isLoading ? (
          <>
            <div className="w-3.5 h-3.5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
            <span>Loading MediaPipe AI...</span>
          </>
        ) : isActive ? (
          <>
            <Camera className="w-4 h-4 text-slate-950" />
            <span>AI GESTURES: ACTIVE</span>
          </>
        ) : (
          <>
            <Hand className="w-4 h-4 text-cyan-400" />
            <span>AI GESTURE CONTROL</span>
          </>
        )}
      </button>
    </div>
  );
};
