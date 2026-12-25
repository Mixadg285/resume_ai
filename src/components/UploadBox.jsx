import { useEffect, useRef, useState } from 'react';
import { PRIMARY } from '../styles';
import Icon from './Icon';

const UploadBox = ({ fileName, isUploading, onSelect }) => {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  // Without this, a file dropped just outside the box would open in the browser
  useEffect(() => {
    const preventOpen = (event) => event.preventDefault();
    window.addEventListener('dragover', preventOpen);
    window.addEventListener('drop', preventOpen);
    return () => {
      window.removeEventListener('dragover', preventOpen);
      window.removeEventListener('drop', preventOpen);
    };
  }, []);

  const handleChange = (event) => {
    const [file] = event.target.files;
    // Reset so picking the same file again still triggers onChange
    event.target.value = '';
    if (file) onSelect(file);
  };

  const handleDragLeave = (event) => {
    // Also fires when moving onto a child element, which is still inside the box
    if (!event.currentTarget.contains(event.relatedTarget)) setIsDragging(false);
  };

  const handleDrop = (event) => {
    setIsDragging(false);
    const [file] = event.dataTransfer.files;
    if (file && !isUploading) onSelect(file);
  };

  return (
    <div
      onDragEnter={() => setIsDragging(!isUploading)}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`border-2 border-dashed border-leaf-700 p-6 flex flex-wrap items-center gap-x-5 gap-y-3 transition-colors ${
        isDragging ? 'bg-marker' : 'bg-white'
      }`}
    >
      <input ref={inputRef} type="file" accept=".pdf,.docx" onChange={handleChange} className="hidden" />
      <button
        type="button"
        onClick={() => inputRef.current.click()}
        disabled={isUploading}
        className={`${PRIMARY} inline-flex items-center gap-2 text-lg`}
      >
        {isUploading ? (
          <span
            aria-hidden="true"
            className="size-4 rounded-full border-2 border-white/40 border-t-white animate-spin motion-reduce:animate-none"
          />
        ) : (
          <Icon name="upload" />
        )}
        {isUploading ? 'Reading your resume...' : 'Choose your resume'}
      </button>
      <p className="leading-snug">
        <span className="hidden sm:block">{isDragging ? 'Drop it here' : 'or drop it here'}</span>
        <span className={isDragging ? '' : 'text-moss'}>PDF or DOCX, up to 5 MB</span>
      </p>
      {fileName && <p className="w-full font-semibold break-words">{fileName}</p>}
    </div>
  );
};

export default UploadBox;
