import React from 'react';

const PDFViewer = ({ filename }) => {
    const fileUrl = `http://localhost:8080/files/${filename}`;

    return (
        <div className="w-full h-full glass-panel rounded-2xl overflow-hidden shadow-2xl animate-fade-in relative z-10">
            <iframe
                src={fileUrl}
                className="w-full h-full"
                title="PDF Viewer"
            />
        </div>
    );
};

export default PDFViewer;
