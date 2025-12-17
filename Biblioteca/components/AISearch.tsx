import React, { useState } from 'react';
import { BookFormData, MovieFormData, AppMode } from '../types';
import { recommendBooksWithAI, recommendMoviesWithAI } from '../services/geminiService';
import { Search, Sparkles, Plus, Loader2, BookOpen, AlertCircle, Film } from 'lucide-react';

interface AISearchProps {
  onAdd: (item: any) => void;
  mode: AppMode;
}

const AISearch: React.FC<AISearchProps> = ({ onAdd, mode }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addedIndices, setAddedIndices] = useState<number[]>([]);

  const isMovieMode = mode === 'MOVIES';
  const themeColor = isMovieMode ? 'rose' : 'indigo';
  const Icon = isMovieMode ? Film : BookOpen;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsLoading(true);
    setError(null);
    setResults([]);
    setAddedIndices([]);

    try {
      let items = [];
      if (isMovieMode) {
          items = await recommendMoviesWithAI(query);
      } else {
          items = await recommendBooksWithAI(query);
      }
      
      setResults(items);
      if (items.length === 0) {
        setError("A IA não encontrou resultados para essa busca. Tente ser mais específico.");
      }
    } catch (err) {
      setError("Ocorreu um erro ao consultar a IA. Verifique sua conexão ou tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdd = (item: any, index: number) => {
    onAdd(item);
    setAddedIndices(prev => [...prev, index]);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Search Header */}
      <div className="text-center space-y-4">
        <div className={`inline-flex items-center justify-center p-3 rounded-full mb-2 ${isMovieMode ? 'bg-rose-100 dark:bg-rose-900/30' : 'bg-indigo-100 dark:bg-indigo-900/30'}`}>
            <Sparkles className={`w-8 h-8 ${isMovieMode ? 'text-rose-600 dark:text-rose-400' : 'text-indigo-600 dark:text-indigo-400'}`} />
        </div>
        <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
            Descubra {isMovieMode ? 'Filmes & Séries' : 'Livros'} com IA
        </h2>
        <p className="text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
          Peça sugestões, procure por títulos específicos ou descubra novos gêneros. 
          A IA preencherá todos os dados para você.
        </p>
      </div>

      {/* Search Input */}
      <div className={`bg-white dark:bg-slate-900 p-2 rounded-2xl shadow-lg border max-w-2xl mx-auto ${isMovieMode ? 'border-rose-100 dark:border-rose-900/30' : 'border-indigo-100 dark:border-indigo-900/30'}`}>
        <form onSubmit={handleSearch} className="relative flex items-center">
            <Search className={`absolute left-4 w-6 h-6 ${isMovieMode ? 'text-rose-400' : 'text-indigo-400'}`} />
            <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isMovieMode ? "Ex: 'Melhores filmes sci-fi de 2014' ou 'Detalhes de Breaking Bad'" : "Ex: 'Sugira 3 livros de suspense' ou 'Detalhes de 1984'"}
                className="w-full pl-12 pr-4 py-4 bg-transparent border-none outline-none text-lg text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                autoFocus
            />
            <button
                type="submit"
                disabled={isLoading || !query.trim()}
                className={`mr-2 px-6 py-2.5 font-medium rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 text-white
                    ${isMovieMode ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-600 hover:bg-indigo-700'}`}
            >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Pesquisar'}
            </button>
        </form>
      </div>

      {/* Results Area */}
      <div className="space-y-6">
        {error && (
            <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-4 rounded-xl flex items-center gap-3 justify-center max-w-2xl mx-auto border border-red-100 dark:border-red-800">
                <AlertCircle className="w-5 h-5" />
                {error}
            </div>
        )}

        {results.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {results.map((item, index) => {
                    const isAdded = addedIndices.includes(index);
                    const title = item.title;
                    const subtitle = isMovieMode ? item.director : item.author;
                    const date = isMovieMode ? item.releaseYear : (item.publishDate?.split('-')[0] || '');
                    const count = isMovieMode ? `${item.runtime} min` : `${item.pageCount} pág`;

                    return (
                        <div key={index} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:shadow-md transition-all flex flex-col">
                            <div className="flex justify-between items-start mb-3">
                                <div>
                                    <h3 className="font-bold text-lg text-slate-800 dark:text-white">{title}</h3>
                                    <p className={`font-medium ${isMovieMode ? 'text-rose-600 dark:text-rose-400' : 'text-indigo-600 dark:text-indigo-400'}`}>{subtitle}</p>
                                </div>
                                {date && (
                                    <div className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-xs font-semibold text-slate-600 dark:text-slate-400">
                                        {date}
                                    </div>
                                )}
                            </div>
                            
                            <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-3 mb-4 flex-grow">
                                {item.synopsis}
                            </p>

                            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800 mt-auto">
                                <div className="flex items-center gap-4 text-xs text-slate-400 dark:text-slate-500">
                                    <span>{count}</span>
                                    <span>★ {item.rating}</span>
                                </div>
                                <button
                                    onClick={() => handleAdd(item, index)}
                                    disabled={isAdded}
                                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2
                                        ${isAdded 
                                            ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 cursor-default' 
                                            : isMovieMode 
                                                ? 'bg-rose-600 hover:bg-rose-700 text-white' 
                                                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                        }`}
                                >
                                    {isAdded ? (
                                        <>Adicionado ✓</>
                                    ) : (
                                        <><Plus className="w-4 h-4" /> Adicionar</>
                                    )}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        )}

        {!isLoading && results.length === 0 && !error && (
             <div className="text-center py-12 opacity-50">
                <Icon className="w-16 h-16 mx-auto mb-4 text-slate-300 dark:text-slate-600" />
                <p className="text-slate-400 dark:text-slate-500">Os resultados aparecerão aqui</p>
             </div>
        )}
      </div>
    </div>
  );
};

export default AISearch;