import React from 'react';
import { Movie, MovieStatus } from '../types';
import { X, Calendar, Clock, Star, BookOpen, User, Film, Tv, Edit2, Trash2 } from 'lucide-react';

interface MovieDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  movie?: Movie;
  onEdit?: (movie: Movie) => void;
  onDelete?: (id: string) => void;
}

const MovieDetailsModal: React.FC<MovieDetailsModalProps> = ({ isOpen, onClose, movie, onEdit, onDelete }) => {
  if (!isOpen || !movie) return null;

  const getStatusColor = (status: MovieStatus) => {
    switch (status) {
      case MovieStatus.WATCHED: return 'bg-rose-100 dark:bg-rose-900/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800';
      case MovieStatus.WATCHING: return 'bg-purple-100 dark:bg-purple-900/40 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-800';
      default: return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700';
    }
  };

  const renderStars = (rating: number) => {
    return (
        <div className="flex items-center gap-1">
            {[...Array(10)].map((_, i) => (
                <Star 
                    key={i} 
                    className={`w-4 h-4 ${i < Math.floor(rating) ? 'fill-yellow-400 text-yellow-400' : 'text-slate-200 dark:text-slate-700'}`} 
                />
            ))}
            <span className="text-lg font-bold text-slate-700 dark:text-slate-200 ml-2">{rating > 0 ? rating : ''}</span>
        </div>
    );
  };

  const isSeries = movie.type === 'SERIES';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={onClose}>
      <div 
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col md:flex-row relative animate-in zoom-in-95 duration-200 border border-slate-200 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 z-10 p-2 bg-white/80 dark:bg-black/50 hover:bg-white dark:hover:bg-black/70 backdrop-blur-md rounded-full transition-colors text-slate-600 dark:text-slate-300"><X className="w-5 h-5" /></button>

        {/* Cover Image Section */}
        <div className="w-full md:w-2/5 bg-slate-100 dark:bg-slate-950 flex items-center justify-center relative overflow-hidden h-64 md:h-auto border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800">
             {movie.coverUrl ? (
                 <>
                    <img src={movie.coverUrl} alt={movie.title} className="w-full h-full object-cover absolute inset-0 blur-xl opacity-50 scale-110" />
                    <img src={movie.coverUrl} alt={movie.title} className="relative w-auto h-[85%] object-contain shadow-2xl rounded-md z-10" />
                 </>
             ) : (
                <div className="flex flex-col items-center justify-center text-slate-300 dark:text-slate-700">
                    {isSeries ? <Tv className="w-20 h-20 mb-2" /> : <Film className="w-20 h-20 mb-2" />}
                    <span>Sem Poster</span>
                </div>
             )}
        </div>

        {/* Details Section */}
        <div className="w-full md:w-3/5 p-6 md:p-8 overflow-y-auto custom-scrollbar flex flex-col">
            <div className="mb-6 flex-1">
                <div className="flex gap-2 mb-3">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${getStatusColor(movie.status)}`}>{movie.status}</span>
                    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${isSeries ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300 border-indigo-200' : 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300 border-rose-200'}`}>
                        {isSeries ? <Tv className="w-3 h-3" /> : <Film className="w-3 h-3" />} {isSeries ? 'Série' : 'Filme'}
                    </span>
                    {movie.watchYear && <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700">Visto em {movie.watchYear}</span>}
                </div>
                
                <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white leading-tight mb-2">{movie.title}</h2>
                <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-medium text-lg"><User className="w-5 h-5" /> {movie.director}</div>

                <div className="grid grid-cols-2 gap-4 my-6">
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                        <div className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold mb-1 flex items-center gap-1"><Calendar className="w-3 h-3" /> Lançamento</div>
                        <div className="text-slate-800 dark:text-slate-200 font-medium">{movie.releaseYear || "Desconhecido"}</div>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                        <div className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold mb-1 flex items-center gap-1"><Clock className="w-3 h-3" /> Duração</div>
                        <div className="text-slate-800 dark:text-slate-200 font-medium">{movie.runtime ? `${movie.runtime} min` : "N/A"}</div>
                    </div>
                </div>

                <div className="mb-6">
                    <div className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold mb-2 flex items-center gap-1"><Star className="w-3 h-3" /> Avaliação (0-10)</div>
                    {renderStars(movie.rating)}
                </div>

                <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold mb-2 flex items-center gap-1"><BookOpen className="w-3 h-3" /> Sinopse</div>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-sm md:text-base text-justify whitespace-pre-wrap">{movie.synopsis || "Nenhuma sinopse fornecida."}</p>
                </div>
            </div>

            {/* Action Buttons */}
            {(onEdit || onDelete) && (
                <div className="flex gap-3 pt-6 border-t border-slate-100 dark:border-slate-800 mt-auto">
                    {onEdit && (
                        <button 
                            onClick={() => onEdit(movie)}
                            className="flex-1 py-2.5 bg-slate-900 dark:bg-rose-600 hover:bg-slate-800 dark:hover:bg-rose-700 text-white rounded-xl font-medium flex items-center justify-center gap-2 transition-colors"
                        >
                            <Edit2 className="w-4 h-4" /> Editar
                        </button>
                    )}
                    {onDelete && (
                        <button 
                            onClick={() => onDelete(movie.id)}
                            className="px-4 py-2.5 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 rounded-xl font-medium flex items-center justify-center gap-2 transition-colors"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    )}
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default MovieDetailsModal;