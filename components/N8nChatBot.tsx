
import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { Message } from '../types';
import { createChat, getGroundedResponse, getComplexResponse, generateSpeech, transcribeAudio } from '../services/geminiService';
import type { Chat } from '@google/genai';
import { SendIcon, LoadingIcon, SearchIcon, BrainIcon, VolumeIcon, VolumeOffIcon, CopyIcon, MicIcon } from './icons/Icons';

const N8nChatBot: React.FC = () => {
    const [chat, setChat] = useState<Chat | null>(null);
    const [messages, setMessages] = useState<Message[]>([
        { role: 'model', text: 'Oi! Quero te ajudar a criar um workflow para o n8n. Conte, por texto, voz ou envie um link de vídeo do YouTube, qual automação você deseja montar. Vou te fazer perguntas para entender todos os detalhes!' }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [useGrounding, setUseGrounding] = useState(false);
    const [useThinkingMode, setUseThinkingMode] = useState(false);
    const [isTtsEnabled, setIsTtsEnabled] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [isTranscribing, setIsTranscribing] = useState(false);

    const chatEndRef = useRef<HTMLDivElement>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);

    useEffect(() => {
        setChat(createChat());
    }, []);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const playAudio = useCallback((base64Audio: string) => {
        const audioSrc = `data:audio/mpeg;base64,${base64Audio}`;
        if (audioRef.current) {
            audioRef.current.src = audioSrc;
            audioRef.current.play().catch(e => console.error("Audio playback failed:", e));
        }
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const youtubeRegex = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/;
        const isYoutubeLink = youtubeRegex.test(input);
        
        let submissionText = input;
        if (isYoutubeLink) {
            submissionText = `The user has provided a YouTube link: ${input}. Please follow your system instructions for handling YouTube links to suggest relevant n8n workflows and ask clarifying questions.`;
        }
        
        const userMessage: Message = { role: 'user', text: submissionText };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            let responseText = '';
            let sources: { uri: string; title: string }[] = [];

            if (useGrounding) {
                const response = await getGroundedResponse(submissionText);
                responseText = response.text;
                sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
                    ?.map((chunk: any) => chunk.web)
                    .filter(Boolean) || [];

            } else if (useThinkingMode) {
                const response = await getComplexResponse(submissionText);
                responseText = response.text;
            } else {
                if (!chat) throw new Error("Chat not initialized");
                const response = await chat.sendMessage({ message: submissionText });
                responseText = response.text;
            }

            const modelMessage: Message = { role: 'model', text: responseText, sources };
            setMessages(prev => [...prev, modelMessage]);

            if (isTtsEnabled && responseText) {
                const audio = await generateSpeech(responseText);
                if (audio) {
                    playAudio(audio);
                }
            }
        } catch (error) {
            console.error(error);
            setMessages(prev => [...prev, { role: 'model', text: 'Desculpe, ocorreu um erro. Por favor, tente novamente.' }]);
        } finally {
            setIsLoading(false);
        }
    };

    const copyToJson = (text: string) => {
        const codeBlockRegex = /```json\n([\s\S]*?)\n```/;
        const match = text.match(codeBlockRegex);
        if (match && match[1]) {
            navigator.clipboard.writeText(match[1]);
        }
    };

    const handleMicClick = () => {
        if (isRecording) {
            mediaRecorderRef.current?.stop();
            setIsRecording(false);
        } else {
            navigator.mediaDevices.getUserMedia({ audio: true })
                .then(stream => {
                    audioChunksRef.current = [];
                    const mediaRecorder = new MediaRecorder(stream);
                    mediaRecorderRef.current = mediaRecorder;
                    mediaRecorder.ondataavailable = (event) => {
                        audioChunksRef.current.push(event.data);
                    };
                    mediaRecorder.onstop = async () => {
                        setIsTranscribing(true);
                        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                        const reader = new FileReader();
                        reader.readAsDataURL(audioBlob);
                        reader.onloadend = async () => {
                            const base64Audio = (reader.result as string).split(',')[1];
                            const transcribedText = await transcribeAudio(base64Audio, audioBlob.type);
                            setInput(transcribedText);
                            setIsTranscribing(false);
                        };
                        stream.getTracks().forEach(track => track.stop());
                    };
                    mediaRecorder.start();
                    setIsRecording(true);
                })
                .catch(err => console.error("Error accessing microphone:", err));
        }
    };

    return (
        <div className="flex flex-col h-full bg-gray-800 rounded-lg shadow-xl">
            <div className="p-4 border-b border-gray-700">
                <h2 className="text-xl font-bold">n8n Workflow Chatbot</h2>
                <p className="text-sm text-gray-400">Your AI assistant for building automations.</p>
            </div>
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
                {messages.map((msg, index) => (
                    <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-xl p-4 rounded-2xl shadow ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-gray-700 text-gray-200 rounded-bl-none'}`}>
                            {msg.text.split(/(```json[\s\S]*?```)/g).map((part, i) => {
                                if (part.startsWith('```json')) {
                                    return (
                                        <div key={i} className="relative bg-gray-900 rounded-lg my-2">
                                            <button onClick={() => copyToJson(part)} className="absolute top-2 right-2 p-1 bg-gray-700 rounded-md hover:bg-gray-600">
                                                <CopyIcon/>
                                            </button>
                                            <pre className="p-4 text-sm text-yellow-300 overflow-x-auto"><code className="language-json">{part.replace(/```json\n|```/g, '')}</code></pre>
                                        </div>
                                    );
                                }
                                return <p key={i} className="whitespace-pre-wrap">{part}</p>;
                            })}
                            {msg.sources && msg.sources.length > 0 && (
                                <div className="mt-4 pt-2 border-t border-gray-600">
                                    <h4 className="text-xs font-semibold mb-1 text-gray-400">Sources:</h4>
                                    <ul className="space-y-1">
                                        {msg.sources.map((source, i) => (
                                            <li key={i}><a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline text-sm truncate">{source.title || source.uri}</a></li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
                {isLoading && (
                    <div className="flex justify-start">
                        <div className="p-4 rounded-lg bg-gray-700 flex items-center space-x-2">
                            <LoadingIcon />
                            <span className="text-gray-300 animate-pulse">AI is thinking...</span>
                        </div>
                    </div>
                )}
                <div ref={chatEndRef} />
            </div>
            <div className="p-4 border-t border-gray-700">
                <form onSubmit={handleSubmit} className="flex items-center gap-4">
                    <div className="flex-1 relative">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder={isRecording ? "Recording..." : isTranscribing ? "Transcribing..." : "Describe your automation goal..."}
                            className="w-full px-4 py-3 pr-12 bg-gray-700 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                            disabled={isLoading || isRecording || isTranscribing}
                        />
                        <button type="submit" disabled={isLoading || !input.trim() || isRecording || isTranscribing} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-blue-600 hover:bg-blue-500 disabled:bg-gray-500 transition-colors">
                            <SendIcon />
                        </button>
                    </div>
                    <div className="flex items-center gap-2">
                         <button type="button" onClick={handleMicClick} disabled={isTranscribing} className={`p-2 rounded-full transition-colors ${isRecording ? 'bg-red-600 animate-pulse' : 'bg-gray-600 hover:bg-gray-500'}`} title="Record Audio">
                            {isTranscribing ? <LoadingIcon /> : <MicIcon />}
                        </button>
                         <button type="button" onClick={() => setUseGrounding(!useGrounding)} className={`p-2 rounded-full transition-colors ${useGrounding ? 'bg-green-600' : 'bg-gray-600 hover:bg-gray-500'}`} title="Toggle Search Grounding">
                            <SearchIcon />
                        </button>
                        <button type="button" onClick={() => setUseThinkingMode(!useThinkingMode)} className={`p-2 rounded-full transition-colors ${useThinkingMode ? 'bg-purple-600' : 'bg-gray-600 hover:bg-gray-500'}`} title="Toggle Thinking Mode">
                            <BrainIcon />
                        </button>
                        <button type="button" onClick={() => setIsTtsEnabled(!isTtsEnabled)} className={`p-2 rounded-full transition-colors ${isTtsEnabled ? 'bg-blue-600' : 'bg-gray-600 hover:bg-gray-500'}`} title="Toggle TTS">
                            {isTtsEnabled ? <VolumeIcon /> : <VolumeOffIcon />}
                        </button>
                    </div>
                </form>
            </div>
            <audio ref={audioRef} className="hidden" />
        </div>
    );
};

export default N8nChatBot;
