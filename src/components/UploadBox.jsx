import { useEffect, useRef, useState } from 'react';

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
      className={`border-2 border-dashed rounded-xl px-4 py-8 sm:p-10 transition-colors ${
        isDragging ? 'bg-indigo-100 border-indigo-500' : 'bg-indigo-50/50 border-indigo-200'
      }`}
    >
      <input ref={inputRef} type="file" accept=".pdf,.docx" onChange={handleChange} className="hidden" />
      <p className="hidden sm:block mb-4 text-slate-600">
        {isDragging ? 'Drop it here' : 'Drag your resume here, or'}
      </p>
      <button
        type="button"
        onClick={() => inputRef.current.click()}
        disabled={isUploading}
        className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-500 disabled:cursor-wait text-white font-medium py-3 px-8 rounded-full shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
      >
        {isUploading && (
          <span
            aria-hidden="true"
            className="size-4 rounded-full border-2 border-white/40 border-t-white animate-spin motion-reduce:animate-none"
          />
        )}
        {isUploading ? 'Analyzing...' : 'Choose File'}
      </button>
      <p className="mt-4 text-sm text-slate-600">PDF or DOCX, up to 5 MB</p>
      {fileName && <p className="mt-2 text-sm font-medium text-slate-700 break-words">{fileName}</p>}
    </div>
  );
};

export default UploadBox;
