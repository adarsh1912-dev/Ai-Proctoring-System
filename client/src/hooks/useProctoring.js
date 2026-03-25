import { useState, useEffect, useRef, useCallback } from 'react';
import { FilesetResolver, FaceLandmarker } from '@mediapipe/tasks-vision';
import * as tf from '@tensorflow/tfjs';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import { io } from 'socket.io-client';

// We now use relative paths so Nginx proxies them to the backend locally or remotely over Cloudflare!
const SOCKET_URL = '/';
const API_URL = '/api/violations';
const USER_ID = 'DEMO_USER_123'; // Placeholder for actual auth

export function useProctoring(videoRef) {
  const [isReady, setIsReady] = useState(false);
  const [trustScore, setTrustScore] = useState(100);
  const [recentViolations, setRecentViolations] = useState([]);
  
  const faceLandmarkerRef = useRef(null);
  const objectDetectorRef = useRef(null);
  const socketRef = useRef(null);
  
  // Timers to prevent spamming violations
  const violationCooldowns = useRef({
    'Gaze': 0,
    'Head Pose': 0,
    'Cell Phone': 0,
    'Multiple Persons': 0
  });

  // Gaze tracking state
  const outOfBoundsStartTime = useRef(null);

  const logViolation = useCallback(async (type) => {
    const now = Date.now();
    // 5 seconds cooldown per violation type
    if (now - violationCooldowns.current[type] < 5000) return;
    violationCooldowns.current[type] = now;

    console.warn(`Violation Detected: ${type}`);
    
    // Deduct trust score
    setTrustScore((prev) => Math.max(0, prev - 10));
    setRecentViolations((prev) => [{ type, timestamp: new Date() }, ...prev]);

    try {
      // In a real app we would capture a frame from the videoRef.current
      await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: USER_ID,
          type,
          screenshotUrl: '' // placeholder for base64 screenshot
        }),
      });
    } catch (err) {
      console.error('Failed to log violation via API:', err);
    }
  }, []);

  // Initialize models
  useEffect(() => {
    let active = true;

    const setupAI = async () => {
      try {
        console.log('Initializing MediaPipe...');
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );
        
        const faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
            delegate: "GPU" // WebGPU/WebGL acceleration
          },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: true
        });

        console.log('Initializing TensorFlow Object Detection...');
        await tf.ready();
        const objectDetector = await cocoSsd.load();

        if (active) {
          faceLandmarkerRef.current = faceLandmarker;
          objectDetectorRef.current = objectDetector;
          setIsReady(true);
        }
      } catch (err) {
        console.error('Error initializing CV Models:', err);
      }
    };

    socketRef.current = io(SOCKET_URL);

    setupAI();

    return () => {
      active = false;
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  const detectFrame = useCallback(async () => {
    if (!videoRef.current || !faceLandmarkerRef.current || !objectDetectorRef.current || videoRef.current.readyState < 2) {
      return;
    }

    const video = videoRef.current;
    const nowInMs = performance.now();

    // 1. MediaPipe Face tracking
    const faceResult = faceLandmarkerRef.current.detectForVideo(video, nowInMs);
    
    if (faceResult.faceBlendshapes && faceResult.faceBlendshapes.length > 0) {
      const blendshapes = faceResult.faceBlendshapes[0].categories;
      
      // Look for eye movement outside 25% boundary. 
      // MediaPipe provides blendshapes for gaze (e.g. eyeLookOutRight, eyeLookInRight...)
      // Simplistic synthetic threshold: if extreme look values exceed 0.25 (25%) -> gaze violation
      
      const gazeVals = blendshapes.filter(b => b.categoryName.startsWith('eyeLook'));
      const isLookingAway = gazeVals.some(b => b.score > 0.50); // Using 0.5 score as heuristic threshold

      if (isLookingAway) {
        if (!outOfBoundsStartTime.current) {
          outOfBoundsStartTime.current = nowInMs;
        } else if (nowInMs - outOfBoundsStartTime.current > 2000) {
          // > 2 seconds
          logViolation('Gaze');
          outOfBoundsStartTime.current = null; // reset to avoid spam
        }
      } else {
        outOfBoundsStartTime.current = null;
      }

      // 2. Head Pose > 35 degrees
      // We can use the facial transformation matrix to extract yaw, pitch, roll.
      // Alternatively, use head movement blendshapes / simplistic calculation.
      if (faceResult.facialTransformationMatrixes && faceResult.facialTransformationMatrixes.length > 0) {
        const matrix = faceResult.facialTransformationMatrixes[0].data;
        // matrix is 4x4. pitch/yaw/roll can be derived.
        // yaw = atan2(m[1], m[0])
        const yaw = Math.atan2(matrix[1], matrix[0]); 
        const pitch = Math.atan2(-matrix[2], Math.sqrt(matrix[6]*matrix[6] + matrix[10]*matrix[10]));
        
        // Convert to degrees
        const yawDeg = Math.abs((yaw * 180) / Math.PI);
        const pitchDeg = Math.abs((pitch * 180) / Math.PI);

        // Simple check (Values will need calibration in real world)
        if (yawDeg > 35 || pitchDeg > 35) {
          logViolation('Head Pose');
        }
      }
    }

    // 3. TFJS Object Detection (throttle to save performance, not every frame)
    // Run every 1000ms
    if (!detectFrame.lastObjDetect || nowInMs - detectFrame.lastObjDetect > 1000) {
      detectFrame.lastObjDetect = nowInMs;
      const predictions = await objectDetectorRef.current.detect(video);
      
      let personCount = 0;
      let cellPhoneDetected = false;

      predictions.forEach((pred) => {
        if (pred.class === 'person') personCount++;
        if (pred.class === 'cell phone') cellPhoneDetected = true;
      });

      if (cellPhoneDetected) logViolation('Cell Phone');
      if (personCount > 1) logViolation('Multiple Persons');
    }

    // Return the results for Canvas overlay drawing if needed
    return {
      faceLandmarks: faceResult.faceLandmarks,
      width: video.videoWidth,
      height: video.videoHeight
    };
  }, [videoRef, logViolation]);

  return {
    isReady,
    trustScore,
    recentViolations,
    detectFrame
  };
}
