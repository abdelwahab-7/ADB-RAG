import React, { useState } from 'react';

const Sidebar = ({ onUploadSuccess }) => {
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleUpload = async () => {
        if (!file) return alert("Please select a file first!");
        setLoading(true);

        const formData = new FormData();
        formData.append('file', file); // 'file' must match your Flask request.files['file']

        try {
            const res = await fetch('http://127.0.0.1:8000/upload', {
                method: 'POST',
                body: formData,
            });
            const data = await res.json();
            alert(data.message || "Upload successful!");
            if (onUploadSuccess) onUploadSuccess(file.name);
        } catch (err) {
            console.error("Upload failed", err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <aside className="w-72 bg-zinc-900 border-r border-zinc-800 p-6 flex flex-col h-full">
            <h2 className="text-xl font-bold mb-6 text-blue-500">Knowledge Base</h2>
            <div className="border-2 border-dashed border-zinc-700 rounded-xl p-4 bg-zinc-800/50">
                <input 
                    type="file" 
                    onChange={(e) => setFile(e.target.files[0])} 
                    className="text-xs text-zinc-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-blue-600 file:text-white hover:file:bg-blue-500"
                />
                <button 
                    onClick={handleUpload}
                    disabled={loading}
                    className="mt-4 w-full bg-zinc-700 hover:bg-zinc-600 py-2 rounded-lg text-sm transition-all"
                >
                    {loading ? "Processing... ⏳" : "📤 Index Document"}
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
