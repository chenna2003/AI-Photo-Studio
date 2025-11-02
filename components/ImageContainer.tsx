
import React from 'react';
import { Spinner } from './Spinner';

interface ImageContainerProps {
  title: string;
  imageSrc: string | null;
  isLoading?: boolean;
  children?: React.ReactNode;
}

export const ImageContainer: React.FC<ImageContainerProps> = ({ title, imageSrc, isLoading = false, children }) => {
  return (
    <div>
      <h3 className="text-lg font-semibold text-slate-200 mb-2">{title}</h3>
      <div className="aspect-w-1 aspect-h-1 w-full bg-slate-900/70 rounded-lg overflow-hidden border-2 border-slate-700 relative">
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <Spinner />
          </div>
        ) : imageSrc ? (
          <img
            src={imageSrc}
            alt={title}
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center p-4">
            {children}
          </div>
        )}
      </div>
    </div>
  );
};
