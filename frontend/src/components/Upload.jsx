import React, { useState } from 'react';
import axios from 'axios';
import { FiUploadCloud } from 'react-icons/fi';

const Upload = ({ onUploadSuccess }) => {
    const [dragActive, setDragActive] = useState(false);
    const [uploading, setUploading] = useState(false);

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
        }
    };

    const handleFile = async (file) => {
        if (file.type !== "application/pdf") {
            alert("Please upload a PDF file.");
            return;
        }

        setUploading(true);
        const formData = new FormData();
        formData.append("file", file);

        try {
            const response = await axios.post("http://localhost:8080/upload", formData, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });
            setUploading(false);
            onUploadSuccess(response.data.filename);
        } catch (error) {
            console.error("Error uploading file:", error);
            setUploading(false);
            alert("Error uploading file.");
        }
    };

    return (
        <div className="flex flex-col items-center justify-center p-10 glass-panel rounded-3xl w-full max-w-xl mx-auto transform transition-all hover:scale-[1.01]">
            <div className="mb-8 text-center p-6 bg-gradient-to-b from-primary/20 to-transparent rounded-full mb-6">
                <FiUploadCloud className="text-6xl text-primary animate-pulse-slow" />
            </div>

            <h2 className="text-3xl font-bold text-white mb-3 tracking-tight">Upload Document</h2>
            <p className="text-gray-400 mb-8 text-center max-w-sm">
                Drag and drop your PDF here, or click to browse. We'll translate it instantly.
            </p>

            <div
                className={`w-full h-80 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition-all duration-300 group cursor-pointer relative overflow-hidden
                ${dragActive
                        ? 'border-primary bg-primary/20 scale-[1.02] shadow-[0_0_30px_rgba(99,102,241,0.3)]'
                        : 'border-white/10 bg-white/5 hover:border-primary/50 hover:bg-white/10'
                    }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
            >
                <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>

                <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    accept="application/pdf"
                    onChange={handleChange}
                />
                <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center z-10 w-full h-full justify-center">
                    <div className={`p-4 rounded-full bg-white/5 mb-4 group-hover:bg-primary/20 transition-colors duration-300 ${uploading ? 'animate-bounce' : ''}`}>
                        <FiUploadCloud className="text-4xl text-gray-300 group-hover:text-primary transition-colors" />
                    </div>
                    <span className="text-gray-200 text-lg font-medium group-hover:text-white transition-colors">
                        {uploading ? "Processing..." : "Drop PDF Here"}
                    </span>
                    <span className="text-gray-500 text-sm mt-2 font-medium bg-black/20 px-3 py-1 rounded-full">
                        .PDF files only
                    </span>
                </label>
            </div>
        </div>
    );
};

export default Upload;
