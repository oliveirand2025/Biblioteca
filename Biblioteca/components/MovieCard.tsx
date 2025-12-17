import React from 'react';
import { Movie, MovieStatus } from '../types';
import { Edit2, Trash2, Calendar, Clock, Star, Film, Tv } from 'lucide-react';

interface MovieCardProps {
  movie: Movie;
  onEdit: (movie: Movie) => void;
  onDelete: (id: string) => void;
  onView: (movie: Movie) => void;
}

const MovieCard: React.FC<MovieCardProps> = ({ movie, onEdit, onDelete, onView }) => {
  const getStatusColor = (status: MovieStatus) => {
    switch (status) {
      case MovieStatus.WATCHED: return 'bg-rose-100 dark:bg-rose-900/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800';
      case MovieStatus.WATCHING: return 'bg-purple-100 dark:bg-purple-900/40 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-800';
      default: return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700';
    }
  };

  const renderStars = (rating: number) => {
    return (
        <div className="flex items-center gap-[1px]">
            {[...Array(5)].map((_, i) => (
                <Star 
                    key={i} 
                    className={`w-2 h-2 ${i < Math.floor(rating / 2) ? 'fill-yellow-400 text-yellow-400' : 'text-slate-200 dark:text-slate-700'}`} 
                />
            ))}
            <span className="text-[10px] text-slate-500 dark:text-slate-400 ml-1 font-medium leading-none mt-0.5">{rating > 0 ? rating : ''}</span>
        </div>
    );
  };

  const isSeries = movie.type === 'SERIES';

  return (
    <div 
        onClick={() => onView(movie)}
        className="group bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-lg dark:hover:shadow-rose-900/20 transition-all duration-300 flex flex-col h-full overflow-hidden cursor-pointer relative"
    >
      {/* Image Container - Reduced Height */}
      <div className="relative h-44 shrink-0 overflow-hidden bg-slate-50 dark:bg-slate-800 border-b border-slate-100 dark:border-slate-800">
        {movie.coverUrl ? (
          <img 
            src={movie.coverUrl} 
            alt={movie.title} 
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://picsum.photos/400/600?blur=5';
                (e.target as HTMLImageElement).classList.add('opacity-50');
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 dark:text-slate-600">
             {isSeries ? <Tv className="w-10 h-10 mb-2" /> : <Film className="w-10 h-10 mb-2" />}
             <span className="text-[10px] font-medium">{isSeries ? 'Série' : 'Filme'}</span>
          </div>
        )}
        
        <div className="absolute top-2 left-2 z-10">
            <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider shadow-sm flex items-center gap-1 ${isSeries ? 'bg-indigo-500 text-white' : 'bg-rose-500 text-white'}`}>
                {isSeries ? <><Tv className="w-2.5 h-2.5" /> Série</> : <><Film className="w-2.5 h-2.5" /> Filme</>}
            </span>
        </div>

        <div className="absolute top-2 right-2 z-10">
             <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide border shadow-sm ${getStatusColor(movie.status)}`}>
                 {movie.status === MovieStatus.WATCHED ? (movie.watchYear ? `Visto em ${movie.watchYear}` : movie.status) : movie.status}
             </span>
        </div>
        
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-[2px] z-20">
            <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onEdit(movie); }} className="p-2 bg-white text-rose-600 rounded-full hover:bg-rose-50 hover:scale-110 transition-all shadow-xl cursor-pointer"><Edit2 className="w-4 h-4" /></button>
            <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete(movie.id); }} className="p-2 bg-white text-red-500 rounded-full hover:bg-red-50 hover:scale-110 transition-all shadow-xl cursor-pointer"><Trash2 className="w-4 h-4" /></button>
        </div>
      </div>

      {/* Content Container - Compact */}
      <div className="p-3 flex flex-col flex-1 min-h-[100px]">
        <div className="mb-1">
            <h3 className="font-bold text-slate-800 dark:text-slate-100 line-clamp-2 text-sm leading-snug mb-0.5" title={movie.title}>{movie.title}</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium line-clamp-1">{movie.director}</p>
        </div>

        <div className="mb-2 h-3 flex items-center">
            {movie.rating > 0 ? renderStars(movie.rating) : <span className="text-[10px] text-slate-300 dark:text-slate-600 italic">Sem nota</span>}
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 mt-auto">
            <div className="flex items-center gap-1" title="Ano"><Calendar className="w-2.5 h-2.5" /> {movie.releaseYear || "N/A"}</div>
            <div className="flex items-center gap-1" title="Min"><Clock className="w-2.5 h-2.5" /> {movie.runtime ? `${movie.runtime}m` : "N/A"}</div>
        </div>
      </div>
    </div>
  );
};

export default MovieCard;