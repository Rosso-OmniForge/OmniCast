"use client";

import { useState, useRef, useEffect } from "react";

interface VideoPlayerProps {
  videos: string[];
}

export default function VideoPlayer({ videos }: VideoPlayerProps) {
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleVideoEnded = () => {
    setCurrentVideoIndex((prevIndex) => (prevIndex + 1) % videos.length);
  };

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch((error) => {
        console.error("Autoplay was prevented:", error);
      });
    }
  }, [currentVideoIndex]);

  if (videos.length === 0) {
    return (
      <div className="flex items-center justify-center h-screen bg-black text-white">
        <p>No videos found in the Video directory.</p>
        <p>Please add video files to the `public/Video` directory.</p>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen bg-black">
      <video
        ref={videoRef}
        src={`/Video/${videos[currentVideoIndex]}`}
        onEnded={handleVideoEnded}
        className="absolute top-0 left-0 h-full w-full object-contain"
        autoPlay
        muted // Autoplay with sound is often blocked by browsers
        playsInline
      />
    </div>
  );
}
