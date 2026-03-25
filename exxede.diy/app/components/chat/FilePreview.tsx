import React from 'react';

interface FilePreviewProps {
  files: File[];
  imageDataList: string[];
  setUploadedFiles: (files: File[]) => void;
  setImageDataList: (dataList: string[]) => void;
}

export function FilePreview({ files, imageDataList, setUploadedFiles, setImageDataList }: FilePreviewProps) {
  if (files.length === 0) return null;

  const removeFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    const newImageData = imageDataList.filter((_, i) => i !== index);
    setUploadedFiles(newFiles);
    setImageDataList(newImageData);
  };

  return (
    <div className="absolute bottom-full left-0 right-0 mb-2 p-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
      <div className="space-y-2">
        {files.map((file, index) => (
          <div key={index} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
            <span className="text-sm text-gray-700 dark:text-gray-300">{file.name}</span>
            <button
              onClick={() => removeFile(index)}
              className="text-red-500 hover:text-red-700"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}