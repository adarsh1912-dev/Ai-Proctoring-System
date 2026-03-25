import React, { useRef, useEffect } from 'react';
import { useProctoring } from '../hooks/useProctoring';
import { FaceLandmarker, DrawingUtils } from '@mediapipe/tasks-vision';

export default function ProctorCanvas({ trustScore, recentViolations, setCVContext }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const requestRef = useRef();

  const { isReady, trustScore: hookTrustScore, recentViolations: hookViolations, detectFrame } = useProctoring(videoRef);

  useEffect(() => {
    if (setCVContext) {
      setCVContext({ trustScore: hookTrustScore, recentViolations: hookViolations });
    }
  }, [hookTrustScore, hookViolations, setCVContext]);

  // Start Webcam
  useEffect(() => {
    const startWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Error accessing webcam: ", err);
      }
    };
    startWebcam();
  }, []);

  const renderLoop = async () => {
    if (isReady && videoRef.current && canvasRef.current) {
      const results = await detectFrame();
      
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const video = videoRef.current;

      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      if (results && results.faceLandmarks) {
        const drawingUtils = new DrawingUtils(ctx);
        for (const landmarks of results.faceLandmarks) {
          drawingUtils.drawConnectors(
            landmarks,
            FaceLandmarker.FACE_LANDMARKS_TESSELATION,
            { color: "#C0C0C070", lineWidth: 1 }
          );
          drawingUtils.drawConnectors(
            landmarks,
            FaceLandmarker.FACE_LANDMARKS_FACE_OVAL,
            { color: "#E0E0E0", lineWidth: 2 }
          );
        }
      }
    }
    
    // Loop
    requestRef.current = requestAnimationFrame(renderLoop);
  };

  useEffect(() => {
    if (isReady) {
      requestRef.current = requestAnimationFrame(renderLoop);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [isReady, detectFrame]);

  return (
    <div className="relative rounded-xl overflow-hidden shadow-2xl bg-black aspect-video max-w-4xl mx-auto border border-gray-800">
      {!isReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900 bg-opacity-80 z-20 text-white flex-col">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mb-4"></div>
          <p className="text-sm font-medium">Initializing AI CV Models (WebGPU)...</p>
        </div>
      )}
      <video 
        ref={videoRef}
        autoPlay 
        playsInline 
        muted 
        className="w-full h-full object-cover rounded-xl"
        style={{ transform: 'scaleX(-1)' }} // Mirror the video
      />
      <canvas 
        ref={canvasRef}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        style={{ transform: 'scaleX(-1)' }} // Mirror the canvas to match video
      />
    </div>
  );
}
