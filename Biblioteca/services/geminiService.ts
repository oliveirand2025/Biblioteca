import { GoogleGenAI, Type } from "@google/genai";
import { BookFormData, BookStatus, MovieFormData, MovieStatus, MovieType } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// --- BOOKS ---

export const fetchBookDetailsWithAI = async (title: string, author: string): Promise<Partial<BookFormData>> => {
  if (!apiKey) throw new Error("Chave de API não configurada.");

  try {
    const prompt = `Forneça os detalhes do livro "${title}" ${author ? `do autor ${author}` : ''}. 
    Se o livro não for encontrado, tente o match mais próximo.
    Responda em JSON.
    Sinopse deve ser em Português do Brasil.
    Para a capa (coverUrl), deixe vazio.
    A nota (rating) deve ser de 0 a 10.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            author: { type: Type.STRING },
            publishDate: { type: Type.STRING, description: "YYYY-MM-DD format if possible, or YYYY" },
            pageCount: { type: Type.INTEGER },
            synopsis: { type: Type.STRING },
            rating: { type: Type.NUMBER, description: "Average rating estimation 1-10" },
          },
          required: ["title", "author", "synopsis"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Sem resposta da IA");
    const data = JSON.parse(text);

    return {
      title: data.title,
      author: data.author,
      publishDate: data.publishDate || '',
      pageCount: data.pageCount || 0,
      synopsis: data.synopsis,
      rating: data.rating || 0,
      status: BookStatus.TO_READ,
      coverUrl: ''
    };
  } catch (error) {
    console.error("Error fetching book details:", error);
    throw error;
  }
};

export const recommendBooksWithAI = async (query: string): Promise<BookFormData[]> => {
  if (!apiKey) throw new Error("Chave de API não configurada.");

  try {
    const prompt = `Você é um bibliotecário especialista. O usuário fará um pedido: "${query}".
    Retorne uma lista de livros que atendam a esse pedido.
    Responda APENAS com um JSON Array.
    As sinopses DEVEM ser em Português do Brasil.
    A nota (rating) deve ser de 0 a 10.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              author: { type: Type.STRING },
              publishDate: { type: Type.STRING },
              pageCount: { type: Type.INTEGER },
              synopsis: { type: Type.STRING },
              rating: { type: Type.NUMBER },
            },
            required: ["title", "author", "synopsis"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    const list = JSON.parse(text);
    
    return list.map((item: any) => ({
        title: item.title,
        author: item.author,
        publishDate: item.publishDate || 'Desconhecida',
        pageCount: item.pageCount || 0,
        synopsis: item.synopsis || '',
        rating: item.rating || 0,
        coverUrl: '',
        status: BookStatus.TO_READ
    }));
  } catch (error) {
    console.error("Error recommending books:", error);
    throw error;
  }
};

// --- MOVIES & SERIES ---

export const fetchMovieDetailsWithAI = async (title: string, director: string): Promise<Partial<MovieFormData>> => {
  if (!apiKey) throw new Error("Chave de API não configurada.");

  try {
    const prompt = `Forneça os detalhes da obra audiovisual "${title}" ${director ? `do diretor/criador ${director}` : ''}. 
    Identifique se é um filme (MOVIE) ou uma série (SERIES).
    Se não for encontrado, tente o match mais próximo.
    Responda em JSON.
    Sinopse deve ser em Português do Brasil.
    Runtime deve ser em minutos totais (média se for série).
    A nota (rating) deve ser de 0 a 10.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            director: { type: Type.STRING, description: "Director or Creator" },
            releaseYear: { type: Type.STRING, description: "YYYY" },
            runtime: { type: Type.INTEGER, description: "Duration in minutes" },
            synopsis: { type: Type.STRING },
            rating: { type: Type.NUMBER, description: "Rating 1-10" },
            type: { type: Type.STRING, description: "MOVIE or SERIES"}
          },
          required: ["title", "director", "synopsis", "type"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Sem resposta da IA");
    const data = JSON.parse(text);
    
    // Normalize type
    let detectedType: MovieType = 'MOVIE';
    if (data.type && data.type.toUpperCase().includes('SERIE')) detectedType = 'SERIES';

    return {
      title: data.title,
      director: data.director,
      releaseYear: data.releaseYear || '',
      runtime: data.runtime || 0,
      synopsis: data.synopsis,
      rating: data.rating || 0,
      status: MovieStatus.TO_WATCH,
      coverUrl: '',
      type: detectedType
    };
  } catch (error) {
    console.error("Error fetching movie details:", error);
    throw error;
  }
};

export const recommendMoviesWithAI = async (query: string): Promise<MovieFormData[]> => {
  if (!apiKey) throw new Error("Chave de API não configurada.");

  try {
    const prompt = `Você é um crítico de cinema especialista. O usuário fará um pedido: "${query}".
    Retorne uma lista de filmes ou séries que atendam a esse pedido.
    Identifique claramente se cada item é filme (MOVIE) ou série (SERIES).
    Responda APENAS com um JSON Array.
    As sinopses DEVEM ser em Português do Brasil.
    A nota (rating) deve ser de 0 a 10.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              director: { type: Type.STRING },
              releaseYear: { type: Type.STRING },
              runtime: { type: Type.INTEGER },
              synopsis: { type: Type.STRING },
              rating: { type: Type.NUMBER },
              type: { type: Type.STRING, description: "MOVIE or SERIES"}
            },
            required: ["title", "director", "synopsis", "type"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    const list = JSON.parse(text);
    
    return list.map((item: any) => {
        let detectedType: MovieType = 'MOVIE';
        if (item.type && item.type.toUpperCase().includes('SERIE')) detectedType = 'SERIES';

        return {
            title: item.title,
            director: item.director,
            releaseYear: item.releaseYear || 'Desconhecido',
            runtime: item.runtime || 0,
            synopsis: item.synopsis || '',
            rating: item.rating || 0,
            coverUrl: '',
            status: MovieStatus.TO_WATCH,
            type: detectedType
        };
    });
  } catch (error) {
    console.error("Error recommending movies:", error);
    throw error;
  }
};