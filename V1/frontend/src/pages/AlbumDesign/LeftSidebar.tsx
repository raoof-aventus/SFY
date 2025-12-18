import { CSSProperties, useState } from 'react';
import { Wand2, Grid3x3, List, Upload, Trash2, MoveRight, } from 'lucide-react';
import { UploadedImage, ViewMode } from './types';

interface LeftSidebarProps {
  images: UploadedImage[];
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onUpload: (files: FileList) => void;
  onDeleteImage: (id: string) => void;
  onAutoFill: () => void;
  uploadProgress: number;
  onReplaceImage?: (id: string) => void;
  className?: string;
  style?: CSSProperties;
}

export default function LeftSidebar({
  images,
  viewMode,
  onViewModeChange,
  onUpload,
  onDeleteImage,
  onAutoFill,
  uploadProgress,
  className,
  style,
}: LeftSidebarProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files?.length) {
      onUpload(event.dataTransfer.files);
    }
  };

  const handleFileInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.length) {
      onUpload(event.target.files);
      event.target.value = '';
    }
  };

  const gridClass =
    viewMode === 'large'
      ? 'grid-cols-2 sm:grid-cols-3'
      : viewMode === 'small'
      ? 'grid-cols-3 sm:grid-cols-4'
      : 'grid-cols-1';

  const imageHeight =
    viewMode === 'large' ? 'h-24' : viewMode === 'small' ? 'h-16' : 'h-12';

  return (
    <div className={`flex h-full flex-col bg-white left-sidebar ${className ?? ''}`} style={style}>
      <div className={`p-4 pb-0 md:!pb-4 ${images?.length > 0 ? 'border-b border-gray-200' : ''}`}>
        {/* Upload and Image grid */}
        <div className="flex md:flex-col-reverse gap-5 2xl:gap-0 2xl:flex-row 2xl:items-center justify-between mb-4">          
          <span className="hidden 2xl:inline-flex text-sm font-medium">Upload</span>
          <div className='2xl:hidden'>
            <label className="flex w-fit mx-auto items-center bg-gray-200 px-8 xl:px-[70px] py-2 rounded-md gap-3 text-sm cursor-pointer">
              <Upload className="w-5 h-5 mx-auto" />
              <span className='inline-block'>Upload Images</span>
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={handleFileInput}
              />
            </label>
          </div>
          <div className="flex justify-end items-center gap-1">
            <button
              onClick={onAutoFill}
              className="p-1.5 hover:bg-gray-100 rounded transition-colors"
              title="Autofill"
              type="button"
            >
              <Wand2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => onViewModeChange('large')}
              className={`p-1.5 rounded transition-colors ${
                viewMode === 'large' ? 'bg-gray-800 text-white' : 'hover:bg-gray-100'
              }`}
              title="Large Icons"
              type="button"
            >
              <Grid3x3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => onViewModeChange('small')}
              className={`p-1.5 hidden
                 2xl:block rounded transition-colors ${
                viewMode === 'small' ? 'bg-gray-800 text-white' : 'hover:bg-gray-100'
              }`}
              title="Small Icons"
              type="button"
            >
              <Grid3x3 className="w-3 h-3" />
            </button>
            <button
              onClick={() => onViewModeChange('list')}
              className={`p-1.5 rounded transition-colors ${
                viewMode === 'list' ? 'bg-gray-800 text-white' : 'hover:bg-gray-100'
              }`}
              title="List View"
              type="button"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
        
        {/* Drag and drop images or browse files */}
        <div
          className={`hidden 2xl:block border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
            isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
          <p className="text-sm text-gray-600 mb-2">Drag & drop images here</p>
          <label className="text-xs text-blue-600 cursor-pointer hover:underline">
            or browse files
            <input
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={handleFileInput}
            />
          </label>
        </div>
        {/* Upload progress */}
        {uploadProgress > 0 && uploadProgress < 100 && (
          <div className="mt-3">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <p className="text-xs text-gray-600 mt-1 text-center">{uploadProgress}%</p>
          </div>
        )}
      </div>
      {/* Uploaded files */}
      {images?.length > 0 && 
        <>          
          <div className="relative flex-1 overflow-y-auto p-4 sss"
            style={{
              height: "577px",
              maxHeight: "545px",
              overflowY: "scroll"
            }}
          >
            <div className='absolute top-0 right-0 text-[#133a27] flex justify-end px-8 xl:hidden'>
              <MoveRight />
            </div>
            <div className={`flex overflow-auto xl:grid  dfh xl:gap-2 xl:${gridClass}`}>
              {images.map((image) => (
                <div
                  key={image.id}
                  className={`relative min-w-24 min-h-24 mr-2 xl:min-w-full xl:min-h-full xl:mr-0 xl:w-full xl:h-full group cursor-pointer border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow`}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData('text/plain', image.id);
                    event.dataTransfer.effectAllowed = 'copy';
                  }}
                >
                  <img
                    src={image.image_url}
                    alt={image.file_name}
                    className={`w-full object-cover h-24 xl:${imageHeight}`}
                  />
                  {/* Always-visible delete button on mobile so it stays accessible during drags */}
                  <button
                    onClick={() => onDeleteImage(image.id)}
                    className="absolute top-2 right-2 z-20 xl:hidden p-1.5 bg-white border border-gray-200 rounded-full shadow transition-colors hover:bg-gray-100"
                    title="Delete"
                    type="button"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-gray-600" />
                  </button>
                  {/* Desktop delete button visible on hover */}
                  <button
                    onClick={() => onDeleteImage(image.id)}
                    className="hidden xl:flex absolute top-2 right-2 z-20 p-1.5 bg-white border border-gray-200 rounded-full shadow transition-all duration-200 hover:bg-gray-100 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto"
                    title="Delete"
                    type="button"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-gray-600" />
                  </button>
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                  </div>
                  {viewMode === 'list' && <p className="text-xs p-1 truncate">{image.file_name}</p>}
                </div>
              ))}
            </div>
          </div>
        </>}
    </div>
  );
}
