
import React, { useState, useCallback } from 'react';
import { analyzeImage } from '../services/geminiService';
import { UploadIcon, LoadingIcon } from './icons/Icons';

const ImageAnalyzer: React.FC = () => {
    const [prompt, setPrompt] = useState<string>('');
    const [image, setImage] = useState<string | null>(null);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [result, setResult] = useState<string>('');

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImage(reader.result as string);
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
        if (!prompt || !imageFile) {
            setResult("Please provide an image and a prompt.");
            return;
        }
        setIsLoading(true);
        setResult('');
        try {
            const imageBase64 = await fileToBase64(imageFile);
            const analysisResult = await analyzeImage(prompt, imageBase64, imageFile.type);
            setResult(analysisResult);
        } catch (error) {
            console.error("Image analysis failed:", error);
            setResult("An error occurred during analysis. Please try again.");
        } finally {
            setIsLoading(false);
        }
    }, [prompt, imageFile]);

    return (
        <div className="flex flex-col h-full bg-gray-800 rounded-lg shadow-xl p-6 gap-6 overflow-y-auto">
            <div>
                <h2 className="text-2xl font-bold">Image Analyzer</h2>
                <p className="text-gray-400">Upload an image and ask Gemini to analyze it.</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 items-start">
                <div className="flex flex-col gap-4">
                    <div className="w-full h-64 bg-gray-700 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-500 relative">
                        {image ? (
                            <img src={image} alt="Upload preview" className="max-h-full max-w-full object-contain rounded-lg" />
                        ) : (
                           <div className="text-center text-gray-400">
                                <UploadIcon/>
                                <p>Upload an image to start</p>
                           </div>
                        )}
                    </div>
                    <input type="file" accept="image/*" onChange={handleFileChange} className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500" />

                    <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="What do you want to know about this image?"
                        className="w-full p-3 bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-white min-h-[100px]"
                        rows={4}
                    />
                    <button onClick={handleSubmit} disabled={isLoading || !image || !prompt} className="w-full px-4 py-3 bg-blue-600 rounded-lg font-bold hover:bg-blue-500 disabled:bg-gray-500 transition-colors flex items-center justify-center gap-2">
                        {isLoading && <LoadingIcon />}
                        {isLoading ? 'Analyzing...' : 'Analyze Image'}
                    </button>
                </div>
                
                <div className="bg-gray-900 p-4 rounded-lg min-h-[300px] md:h-full">
                    <h3 className="font-bold text-lg mb-2 text-gray-300">Analysis Result</h3>
                    <div className="prose prose-invert text-gray-300 whitespace-pre-wrap">{result || 'Results will appear here...'}</div>
                </div>
            </div>
        </div>
    );
};

export default ImageAnalyzer;
