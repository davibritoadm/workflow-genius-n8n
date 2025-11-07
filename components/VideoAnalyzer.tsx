
import React, { useState, useCallback } from 'react';
import { analyzeVideo } from '../services/geminiService';
import { UploadIcon, LoadingIcon } from './icons/Icons';

const VideoAnalyzer: React.FC = () => {
    const [prompt, setPrompt] = useState<string>('');
    const [video, setVideo] = useState<string | null>(null);
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [result, setResult] = useState<string>('');
    const [error, setError] = useState<string>('');

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            if (file.size > 25 * 1024 * 1024) { // 25MB limit
                setError('File is too large. Please upload a video smaller than 25MB.');
                return;
            }
            setError('');
            setVideoFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setVideo(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const fileToBase64 = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                const result = reader.result as string;
                resolve(result.split(',')[1]);
            };
            reader.onerror = (error) => reject(error);
        });
    };

    const handleSubmit = useCallback(async () => {
        if (!prompt || !videoFile) {
            setResult("Please provide a video and a prompt.");
            return;
        }
        setIsLoading(true);
        setResult('');
        setError('');
        try {
            const videoBase64 = await fileToBase64(videoFile);
            const analysisResult = await analyzeVideo(prompt, videoBase64, videoFile.type);
            setResult(analysisResult);
        } catch (error) {
            console.error("Video analysis failed:", error);
            setError("An error occurred during analysis. The video might be too long or in an unsupported format. Please try again.");
        } finally {
            setIsLoading(false);
        }
    }, [prompt, videoFile]);

    return (
        <div className="flex flex-col h-full bg-gray-800 rounded-lg shadow-xl p-6 gap-6 overflow-y-auto">
            <div>
                <h2 className="text-2xl font-bold">Video Analyzer</h2>
                <p className="text-gray-400">Upload a short video (under 25MB) and ask Gemini Pro about it.</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 items-start">
                <div className="flex flex-col gap-4">
                     <div className="w-full aspect-video bg-gray-700 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-500 relative">
                        {video ? (
                            <video src={video} controls className="max-h-full max-w-full object-contain rounded-lg" />
                        ) : (
                           <div className="text-center text-gray-400">
                                <UploadIcon/>
                                <p>Upload a video to start</p>
                           </div>
                        )}
                    </div>
                    <input type="file" accept="video/*" onChange={handleFileChange} className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500" />

                    <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="What should I look for in this video?"
                        className="w-full p-3 bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white min-h-[100px]"
                        rows={4}
                    />
                    <button onClick={handleSubmit} disabled={isLoading || !video || !prompt} className="w-full px-4 py-3 bg-blue-600 rounded-lg font-bold hover:bg-blue-500 disabled:bg-gray-500 transition-colors flex items-center justify-center gap-2">
                        {isLoading && <LoadingIcon />}
                        {isLoading ? 'Analyzing...' : 'Analyze Video'}
                    </button>
                </div>
                
                <div className="bg-gray-900 p-4 rounded-lg min-h-[300px] md:h-full">
                    <h3 className="font-bold text-lg mb-2 text-gray-300">Analysis Result</h3>
                    {error && <p className="text-red-400 mb-2">{error}</p>}
                    <div className="prose prose-invert text-gray-300 whitespace-pre-wrap">{result || 'Results will appear here...'}</div>
                </div>
            </div>
        </div>
    );
};

export default VideoAnalyzer;
