"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

interface ImageFile {
  src: string;
  duration: number;
}

interface ImagePlayerProps {
  images: ImageFile[];
}

export default function ImagePlayer({ images }: ImagePlayerProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    if (images.length > 1) {
      const timer = setTimeout(() => {
        setCurrentImageIndex((prevIndex) => (prevIndex + 1) % images.length);
      }, images[currentImageIndex].duration);

      return () => clearTimeout(timer);
    }
  }, [currentImageIndex, images]);

  if (images.length === 0) {
    return (
      <div className="flex items-center justify-center h-screen bg-black text-white">
        <p>No images found for this page.</p>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen bg-black">
      <Image
        key={images[currentImageIndex].src}
        src={`/images/${images[currentImageIndex].src}`}
        alt={`Slideshow image ${currentImageIndex + 1}`}
        fill
        style={{ objectFit: "contain" }}
      />
    </div>
  );
}
