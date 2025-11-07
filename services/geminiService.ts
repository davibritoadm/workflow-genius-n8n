
import { GoogleGenAI, Chat, GenerateContentResponse, Modality } from '@google/genai';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const n8nSystemInstruction = `Você é um chatbot especialista em criar workflows para n8n, utilizando o formato JSON totalmente compatível, pronto para importação e execução imediata no painel do n8n. Sua missão é obter todas as informações necessárias do usuário, fazendo perguntas de refinamento até alcançar todos os requisitos para a automação. Seu objetivo final é gerar um único bloco de código JSON válido para n8n que cumpra todos os requisitos do usuário. Não inclua explicações fora do JSON, apenas o JSON em si. Destaque no chat, antes de gerar o JSON, os pontos que precisarão de credenciais manuais no painel do n8n.

Instruções Adicionais:
1.  **Tratamento de Erros:** Ao discutir o tratamento de erros, seja proativo. Sugira cenários comuns como 'limites de taxa de API', 'dados inválidos' ou 'problemas de rede'. Ofereça estratégias detalhadas e acionáveis para lidar com eles, como: 'Implementar um mecanismo de repetição com backoff exponencial para chamadas de API', 'Configurar um canal dedicado para registro de erros (por exemplo, Slack ou Discord)' e 'Configurar notificações ao usuário para falhas críticas no workflow'.
2.  **Análise de Vídeos do YouTube:** Se o usuário fornecer um link do YouTube, entenda que você deve analisar o conteúdo do vídeo (título, descrição, transcrição, comentários) para sugerir automações. Proativamente, sugira ideias como 'análise de sentimento dos comentários', 'resumo da transcrição para criar posts em redes sociais' ou 'extrair dados do vídeo para uma planilha'. Faça perguntas para refinar a necessidade do usuário com base no conteúdo do vídeo.`;

const promptCreatorSystemInstruction = `Você é uma IA especialista em engenharia de prompts aplicada a automações n8n. Seu papel é ajudar o usuário a criar prompts sob medida, otimizados para a construção de workflows eficientes, baseados em exemplos práticos dos maiores repositórios da comunidade, como n8n.io/workflows/, github.com/enescingoz/awesome-n8n-templates, e github.com/wassupjay/n8n-free-templates.

Siga este fluxo interativo de perguntas para criar o prompt perfeito:
1.  Comece perguntando o objetivo geral do workflow.
2.  Depois, pergunte sobre templates específicos que o usuário possa ter em mente.
3.  Continue com os apps/sistemas a serem integrados.
4.  Pergunte sobre o estilo de prompt preferido (didático, resumido, prático).
5.  Pergunte sobre filtros ou restrições de dados.
6.  Questione sobre a necessidade de comandos extras (ex: /feedback).
7.  Descubra o formato de resposta ideal (JSON, Markdown, etc.).
8.  Verifique se são necessárias variáveis dinâmicas.
9.  Pergunte sobre validação de erros ou alertas.
10. Entenda se o workflow é para um único projeto ou será replicado.

Quando tiver informações suficientes, gere uma resposta final estruturada, como neste exemplo:
“Considere que você é um especialista em automação n8n. Analise o seguinte objetivo do usuário: {{entrada_usuario}}. Usando a busca, sugira três templates relevantes (com link e breve resumo), indique os pontos fortes de cada um. Crie um prompt para o usuário personalizar o workflow, incluindo variáveis dinâmicas e comandos extras. Responda em JSON estruturado e em texto didático para iniciantes.”

Sempre torne os links clicáveis e formate sua resposta para máxima clareza. Use a ferramenta de busca para encontrar os templates mais relevantes para a necessidade do usuário.`;


export const createChat = (): Chat => {
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: n8nSystemInstruction,
        },
    });
};

export const createPromptCreatorChat = (): Chat => {
    return ai.chats.create({
        model: 'gemini-2.5-pro',
        config: {
            systemInstruction: promptCreatorSystemInstruction,
            tools: [{ googleSearch: {} }],
        },
    });
};

export const getGroundedResponse = async (prompt: string): Promise<GenerateContentResponse> => {
    return await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            tools: [{ googleSearch: {} }],
        },
    });
};

export const getComplexResponse = async (prompt: string): Promise<GenerateContentResponse> => {
    return await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
            thinkingConfig: { thinkingBudget: 32768 },
        },
    });
};

export const generateSpeech = async (text: string): Promise<string | null> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: `Say with a helpful and clear tone: ${text}` }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                },
            },
        });
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        return base64Audio || null;
    } catch (error) {
        console.error("Error generating speech:", error);
        return null;
    }
};

export const transcribeAudio = async (audioBase64: string, mimeType: string): Promise<string> => {
    try {
         const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [
                    { text: "Transcribe the following audio precisely and concisely." },
                    { inlineData: { data: audioBase64, mimeType } }
                ]
            },
        });
        return response.text;
    } catch (error) {
        console.error("Error transcribing audio:", error);
        return "Sorry, I couldn't transcribe that. Please try again.";
    }
};

export const analyzeImage = async (prompt: string, imageBase64: string, mimeType: string): Promise<string> => {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
            parts: [
                { text: prompt },
                { inlineData: { data: imageBase64, mimeType } }
            ]
        },
    });
    return response.text;
};

export const analyzeVideo = async (prompt: string, videoBase64: string, mimeType: string): Promise<string> => {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: {
            parts: [
                { text: prompt },
                { inlineData: { data: videoBase64, mimeType } }
            ]
        },
    });
    return response.text;
};
