import React, { useState, useEffect } from 'react';
import { Book, BookFormData, BookStatus } from '../types';
import { X, Sparkles, Loader2, Save, Upload, Image as ImageIcon } from 'lucide-react';
import { fetchBookDetailsWithAI } from '../services/geminiService';

interface BookFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: BookFormData) => Promise<boolean>;
  initialData?: Book;
}

const initialFormState: BookFormData = {
  title: '',
  author: '',
  publishDate: '',
  pageCount: 0,
  coverUrl: '',
  rating: 0,
  synopsis: '',
  status: BookStatus.TO_READ,
  readYear: ''
};

const BookForm: React.FC<BookFormProps> = ({ isOpen, onClose, onSubmit, initialData }) => {
  const [formData, setFormData] = useState<BookFormData>(initialFormState);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setFormData({
            title: initialData.title,
            author: initialData.author,
            publishDate: initialData.publishDate,
            pageCount: initialData.pageCount,
            coverUrl: initialData.coverUrl,
            rating: initialData.rating,
            synopsis: initialData.synopsis,
            status: initialData.status,
            readYear: initialData.readYear || ''
        });
      } else {
        setFormData(initialFormState);
      }
      setError(null);
      setIsSubmitting(false);
    }
  }, [isOpen, initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'pageCount' || name === 'rating' ? Number(value) : value
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError('Por favor, selecione um arquivo de imagem válido (JPEG ou PNG).');
        return;
      }
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, coverUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleMagicFill = async () => {
    if (!formData.title) {
      setError("Por favor, insira pelo menos o título do livro para usar a IA.");
      return;
    }

    setIsLoadingAI(true);
    setError(null);

    try {
      const aiData = await fetchBookDetailsWithAI(formData.title, formData.author);
      setFormData(prev => ({
        ...prev,
        ...aiData,
        coverUrl: prev.coverUrl || (aiData.coverUrl ?? '')
      }));
    } catch (err) {
      setError("Falha ao buscar detalhes com IA. Tente preencher manualmente.");
    } finally {
      setIsLoadingAI(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const success = await onSubmit(formData);
    setIsSubmitting(false);
    if (success) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto relative animate-in fade-in zoom-in duration-200 border border-slate-200 dark:border-slate-800">
        
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex justify-between items-center z-10">
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">
            {initialData ? 'Editar Livro' : 'Adicionar Novo Livro'}
          </h2>
          <button onClick={onClose} disabled={isSubmitting} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors disabled:opacity-50">
            <X className="w-5 h-5 text-slate-500 dark:text-slate-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {!initialData && (
             <div className="mb-6 bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-100 dark:border-indigo-800/50 rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
               <div>
                 <h3 className="font-semibold text-indigo-900 dark:text-indigo-200 flex items-center gap-2">
                   <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                   Preenchimento Inteligente
                 </h3>
                 <p className="text-sm text-indigo-700 dark:text-indigo-300 mt-1">
                   Digite o título e clique na varinha mágica <Sparkles className="w-3 h-3 inline" />.
                 </p>
               </div>
             </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-lg border border-red-100 dark:border-red-800">
              {error}
            </div>
          )}

          <form id="book-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Título</label>
                <div className="relative">
                    <input
                      type="text"
                      name="title"
                      required
                      value={formData.title}
                      onChange={handleChange}
                      disabled={isSubmitting}
                      className="w-full pl-3 pr-10 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-slate-900 dark:text-white placeholder-slate-400 disabled:opacity-70"
                      placeholder="Ex: Dom Casmurro"
                    />
                    <button
                        type="button"
                        onClick={handleMagicFill}
                        disabled={isLoadingAI || !formData.title || isSubmitting}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-indigo-500 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                        {isLoadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Autor</label>
                <input
                  type="text"
                  name="author"
                  required
                  value={formData.author}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-slate-900 dark:text-white placeholder-slate-400 disabled:opacity-70"
                  placeholder="Ex: Machado de Assis"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="col-span-2 md:col-span-1">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status</label>
                    <select
                        name="status"
                        value={formData.status}
                        onChange={handleChange}
                        disabled={isSubmitting}
                        className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-slate-900 dark:text-white disabled:opacity-70"
                    >
                        {Object.values(BookStatus).map(status => (
                            <option key={status} value={status}>{status}</option>
                        ))}
                    </select>
                </div>
                <div className="col-span-1">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Ano Leitura</label>
                    <input
                        type="text"
                        name="readYear"
                        value={formData.readYear}
                        onChange={handleChange}
                        disabled={isSubmitting}
                        className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-slate-900 dark:text-white placeholder-slate-400 disabled:opacity-70"
                        placeholder="Ex: 2024"
                    />
                </div>
                <div className="col-span-1">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Ano Edição</label>
                    <input
                        type="text"
                        name="publishDate"
                        value={formData.publishDate}
                        onChange={handleChange}
                        disabled={isSubmitting}
                        className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-slate-900 dark:text-white placeholder-slate-400 disabled:opacity-70"
                        placeholder="Ex: 1999"
                    />
                </div>
                <div className="col-span-1">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Páginas</label>
                    <input
                        type="number"
                        name="pageCount"
                        min="0"
                        value={formData.pageCount}
                        onChange={handleChange}
                        disabled={isSubmitting}
                        className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-slate-900 dark:text-white disabled:opacity-70"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Capa do Livro</label>
                    <div className="flex gap-2">
                        <div className="flex-1 relative">
                            <input
                                type="text"
                                name="coverUrl"
                                value={formData.coverUrl}
                                onChange={handleChange}
                                disabled={isSubmitting}
                                className="w-full pl-3 pr-10 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-slate-900 dark:text-white placeholder-slate-400 disabled:opacity-70"
                                placeholder="URL ou envie foto"
                            />
                            {formData.coverUrl && (
                                <div className="absolute right-2 top-1/2 -translate-y-1/2 text-emerald-500">
                                    <ImageIcon className="w-4 h-4" />
                                </div>
                            )}
                        </div>
                        <label className={`cursor-pointer bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 p-2 rounded-lg border border-slate-300 dark:border-slate-700 transition-colors ${isSubmitting ? 'opacity-50 pointer-events-none' : ''}`}>
                            <Upload className="w-5 h-5" />
                            <input 
                                type="file" 
                                className="hidden" 
                                accept="image/jpeg, image/png, image/webp"
                                onChange={handleImageUpload}
                                disabled={isSubmitting}
                            />
                        </label>
                    </div>
                </div>
                <div>
                     <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Avaliação (0-10)</label>
                     <div className="flex items-center gap-2">
                        <input 
                            type="range" 
                            name="rating" 
                            min="0" 
                            max="10" 
                            step="0.5" 
                            value={formData.rating} 
                            onChange={handleChange}
                            disabled={isSubmitting}
                            className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 disabled:opacity-70"
                        />
                        <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400 w-8 text-center">{formData.rating}</span>
                     </div>
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Sinopse</label>
                <textarea
                    name="synopsis"
                    rows={4}
                    value={formData.synopsis}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none text-slate-900 dark:text-white placeholder-slate-400 disabled:opacity-70"
                    placeholder="Resumo do livro..."
                ></textarea>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-4 flex justify-end gap-3 z-10 rounded-b-xl">
            <button onClick={onClose} disabled={isSubmitting} className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium rounded-lg transition-colors disabled:opacity-50">Cancelar</button>
            <button type="submit" form="book-form" disabled={isSubmitting} className="px-6 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700 text-white font-medium rounded-lg shadow-md transition-all flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed">
                {isSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Salvando...</> : <><Save className="w-4 h-4" /> Salvar Livro</>}
            </button>
        </div>
      </div>
    </div>
  );
};

export default BookForm;