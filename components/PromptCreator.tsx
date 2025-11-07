
import React, { useState, useRef, useEffect } from 'react';
import type { Message } from '../types';
import { createPromptCreatorChat } from '../services/geminiService';
import type { Chat } from '@google/genai';
import { SendIcon, LoadingIcon, CopyIcon } from './icons/Icons';

const PromptCreator: React.FC = () => {
    const [chat, setChat] = useState<Chat | null>(null);
    const [messages, setMessages] = useState<Message[]>([
        { role: 'model', text: 'Olá! Sou seu especialista em engenharia de prompts para n8n. Qual o objetivo do workflow que você deseja criar? Descreva a automação desejada e eu o guiarei para criar o prompt perfeito.' }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const chatEndRef = useRef<HTMLDivElement>(null);
    const hasSentMessage = useRef(false);

    useEffect(() => {
        setChat(createPromptCreatorChat());
    }, []);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage: Message = { role: 'user', text: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);
        hasSentMessage.current = true;

        try {
            if (!chat) throw new Error("Chat not initialized");
            
            const responseStream = await chat.sendMessageStream({ message: userMessage.text });
            
            let responseText = '';
            setMessages(prev => [...prev, { role: 'model', text: '' }]);

            for await (const chunk of responseStream) {
                responseText += chunk.text;
                setMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[newMessages.length - 1].text = responseText;
                    return newMessages;
                });
            }
        
        } catch (error) {
            console.error(error);
            setMessages(prev => [...prev, { role: 'model', text: 'Desculpe, ocorreu um erro. Por favor, tente novamente.' }]);
        } finally {
            setIsLoading(false);
        }
    };
    
    const copyToClipboard = (text: string) => {
        const codeBlockRegex = /```(json|typescript|javascript|text)?\n([\s\S]*?)\n```/;
        const match = text.match(codeBlockRegex);
        if (match && match[2]) {
            navigator.clipboard.writeText(match[2]);
        } else {
             navigator.clipboard.writeText(text);
        }
    };
    
    const renderMessageContent = (text: string) => {
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const codeBlockRegex = /(```(?:json|typescript|javascript|text)?[\s\S]*?```)/g;
    
        const parts = text.split(codeBlockRegex);
    
        return parts.map((part, index) => {
            if (part.startsWith('```')) {
                const lang = part.match(/```(\w+)/)?.[1] || '';
                const code = part.replace(/```\w*\n|```/g, '');
                return (
                    <div key={index} className="relative bg-gray-900 rounded-lg my-2">
                        <button onClick={() => copyToClipboard(part)} className="absolute top-2 right-2 p-1 bg-gray-700 rounded-md hover:bg-gray-600">
                            <CopyIcon/>
                        </button>
                        <pre className="p-4 pt-8 text-sm text-yellow-300 overflow-x-auto"><code className={`language-${lang}`}>{code}</code></pre>
                    </div>
                );
            } else {
                 const textParts = part.split(urlRegex);
                 return textParts.map((textPart, i) => 
                     urlRegex.test(textPart) ? (
                         <a href={textPart} key={i} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">{textPart}</a>
                     ) : (
                         <span key={i}>{textPart}</span>
                     )
                 );
            }
        });
    };

    return (
        <div className="flex flex-col md:flex-row h-full bg-gray-800 rounded-lg shadow-xl">
             <div className="w-full md:w-1/3 lg:w-1/4 p-4 border-b md:border-b-0 md:border-r border-gray-700 flex flex-col gap-4">
                <h2 className="text-xl font-bold">Prompt Creator</h2>
                <p className="text-sm text-gray-400">
                    Construa prompts otimizados para seus workflows n8n, baseados nos melhores exemplos da comunidade.
                </p>
                <div className="mt-4">
                    <h3 className="font-semibold text-gray-300 mb-2">Repositórios da Comunidade</h3>
                    <ul className="space-y-2 text-sm">
                        <li><a href="https://n8n.io/workflows/" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">n8n.io Workflows</a></li>
                        <li><a href="https://github.com/enescingoz/awesome-n8n-templates" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">Awesome n8n Templates</a></li>
                        <li><a href="https://github.com/wassupjay/n8n-free-templates" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">n8n Free Templates</a></li>
                    </ul>
                </div>
                 <div className="mt-auto text-xs text-gray-500">
                    <p>
                        Use este assistente para refinar suas ideias e gerar prompts que o chatbot principal possa transformar em JSON de workflow.
                    </p>
                </div>
            </div>
            <div className="flex-1 flex flex-col">
                <div className="flex-1 p-4 overflow-y-auto space-y-4">
                    {messages.map((msg, index) => (
                        <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-xl p-4 rounded-2xl shadow ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-gray-700 text-gray-200 rounded-bl-none'}`}>
                               <div className="whitespace-pre-wrap">{renderMessageContent(msg.text)}</div>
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
                    <form onSubmit={handleSubmit} className="flex items-center gap-2">
                        <div className="flex-1 relative">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Descreva sua necessidade de automação..."
                                className="w-full px-4 py-3 pr-12 bg-gray-700 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 text-white"
                                disabled={isLoading}
                            />
                            <button type="submit" disabled={isLoading || !input.trim()} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-blue-600 hover:bg-blue-500 disabled:bg-gray-500 transition-colors">
                                <SendIcon />
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default PromptCreator;