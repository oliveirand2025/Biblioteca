import React from 'react';
import { Book, BookStatus } from '../types';
import { Edit2, Trash2, Calendar, FileText, Star, Book as BookIcon } from 'lucide-react';

interface BookCardProps {
  book: Book;
  onEdit: (book: Book) => void;
  onDelete: (id: string) => void;
  onView: (book: Book) => void;
}

const BookCard: React.FC<BookCardProps> = ({ book, onEdit, onDelete, onView }) => {
  const getStatusColor = (status: BookStatus) => {
    switch (status) {
      case BookStatus.READ: return 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case BookStatus.READING: return 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800';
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

  return (
    <div 
        onClick={() => onView(book)}
        className="group bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-lg dark:hover:shadow-slate-800/50 transition-all duration-300 flex flex-col h-full overflow-hidden cursor-pointer relative"
    >
      {/* Image Container - Vertical Book Format (Aspect Ratio 2:3) */}
      <div className="relative aspect-[2/3] w-full shrink-0 overflow-hidden bg-slate-50 dark:bg-slate-800 border-b border-slate-100 dark:border-slate-800">
        {book.coverUrl ? (
          <img 
            src={book.coverUrl} 
            alt={book.title} 
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://picsum.photos/400/600?blur=5';
                (e.target as HTMLImageElement).classList.add('opacity-50');
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 dark:text-slate-600">
             <BookIcon className="w-12 h-12 mb-2" />
             <span className="text-[10px] font-medium">Sem capa</span>
          </div>
        )}
        <div className="absolute top-2 right-2 z-10">
             <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide border shadow-sm ${getStatusColor(book.status)}`}>
                 {book.status === BookStatus.READ ? (book.readYear ? `Lido em ${book.readYear}` : book.status) : book.status}
             </span>
        </div>
        
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-[2px] z-20">
            <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onEdit(book); }} className="p-2 bg-white text-indigo-600 rounded-full hover:bg-indigo-50 hover:scale-110 transition-all shadow-xl cursor-pointer"><Edit2 className="w-4 h-4" /></button>
            <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete(book.id); }} className="p-2 bg-white text-red-500 rounded-full hover:bg-red-50 hover:scale-110 transition-all shadow-xl cursor-pointer"><Trash2 className="w-4 h-4" /></button>
        </div>
      </div>

      {/* Content Container - Compact */}
      <div className="p-3 flex flex-col flex-1">
        <div className="mb-1">
            <h3 className="font-bold text-slate-800 dark:text-slate-100 line-clamp-2 text-sm leading-snug mb-0.5" title={book.title}>{book.title}</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium line-clamp-1">{book.author}</p>
        </div>

        <div className="mb-2 h-3 flex items-center">
            {book.rating > 0 ? renderStars(book.rating) : <span className="text-[10px] text-slate-300 dark:text-slate-600 italic">Sem nota</span>}
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 mt-auto">
            <div className="flex items-center gap-1"><Calendar className="w-2.5 h-2.5" /> {book.publishDate || "N/A"}</div>
            <div className="flex items-center gap-1"><FileText className="w-2.5 h-2.5" /> {book.pageCount || "N/A"}</div>
        </div>
      </div>
    </div>
  );
};

export default BookCard;