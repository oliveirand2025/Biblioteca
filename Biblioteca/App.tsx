import React, { useState, useEffect, useMemo } from 'react';
import { Book, Movie, BookFormData, MovieFormData, BookStatus, MovieStatus, User, AppMode, MovieType } from './types';
import BookCard from './components/BookCard';
import MovieCard from './components/MovieCard';
import BookForm from './components/BookForm';
import MovieForm from './components/MovieForm';
import BookDetailsModal from './components/BookDetailsModal';
import MovieDetailsModal from './components/MovieDetailsModal';
import AISearch from './components/AISearch';
import AuthPage from './components/AuthPage';
import CSVImporter from './components/CSVImporter';
import { supabase } from './services/supabaseClient';
import { Plus, Search, BookOpen, CheckCircle, Clock, Library, BarChart3, Sparkles, LogOut, User as UserIcon, Loader2, Database, AlertTriangle, Moon, Sun, Film, Tv, Copy, Check, RefreshCw, LayoutGrid } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

// SQL Script for user convenience
const SQL_SETUP_SCRIPT = `
-- 1. Tabela de Livros (Criação se não existir)
create table if not exists books (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  title text not null,
  author text,
  publish_date text,
  page_count integer,
  cover_url text,
  rating numeric,
  synopsis text,
  status text,
  read_year text,
  added_at bigint
);

-- 2. Tabela de Filmes e Séries (Criação se não existir)
create table if not exists movies (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  title text not null,
  director text,
  release_year text,
  runtime integer,
  cover_url text,
  rating numeric,
  synopsis text,
  status text,
  type text default 'MOVIE',
  watch_year text,
  added_at bigint
);

-- 3. Atualização de colunas (caso as tabelas já existam sem elas)
do $$
begin
  if not exists (select 1 from information_schema.columns where table_name='books' and column_name='read_year') then
    alter table books add column read_year text;
  end if;
  if not exists (select 1 from information_schema.columns where table_name='movies' and column_name='watch_year') then
    alter table movies add column watch_year text;
  end if;
  if not exists (select 1 from information_schema.columns where table_name='movies' and column_name='type') then
    alter table movies add column type text default 'MOVIE';
  end if;
end $$;

-- 4. Habilitar RLS (Segurança por Linha)
alter table books enable row level security;
alter table movies enable row level security;

-- 5. Políticas de Acesso para Livros (Recriar para garantir)
drop policy if exists "Users select own books" on books;
drop policy if exists "Users insert own books" on books;
drop policy if exists "Users update own books" on books;
drop policy if exists "Users delete own books" on books;

create policy "Users select own books" on books for select using (auth.uid() = user_id);
create policy "Users insert own books" on books for insert with check (auth.uid() = user_id);
create policy "Users update own books" on books for update using (auth.uid() = user_id);
create policy "Users delete own books" on books for delete using (auth.uid() = user_id);

-- 6. Políticas de Acesso para Filmes
drop policy if exists "Users select own movies" on movies;
drop policy if exists "Users insert own movies" on movies;
drop policy if exists "Users update own movies" on movies;
drop policy if exists "Users delete own movies" on movies;

create policy "Users select own movies" on movies for select using (auth.uid() = user_id);
create policy "Users insert own movies" on movies for insert with check (auth.uid() = user_id);
create policy "Users update own movies" on movies for update using (auth.uid() = user_id);
create policy "Users delete own movies" on movies for delete using (auth.uid() = user_id);

-- 7. Forçar atualização do cache de esquema do Supabase API
NOTIFY pgrst, 'reload schema';
`;

// Helper to extract readable error messages
const getErrorMessage = (error: any, mode: AppMode): string => {
  if (!error) return "Erro desconhecido.";
  const code = error?.code;
  let message = '';
  if (typeof error === 'string') {
      message = error;
  } else if (typeof error === 'object') {
      if (typeof error.message === 'string') message = error.message;
      else if (typeof error.details === 'string') message = error.details;
      else if (typeof error.error_description === 'string') message = error.error_description;
      else if (typeof error.hint === 'string') message = error.hint;
  }
  
  // Detect schema errors (missing table or missing column or schema cache)
  const isSchemaError = 
      code === '42P01' || // undefined_table
      code === '42703' || // undefined_column
      (message && (
          (message.includes('relation') && message.includes('does not exist')) ||
          (message.includes('column') && message.includes('does not exist')) ||
          message.includes('Could not find the table') ||
          message.includes('schema cache') || // Catch cache errors explicitly
          message.includes('Could not find the') // Catch generic missing column errors
      ));

  if (isSchemaError) return 'MISSING_TABLE'; // Triggers setup helper
  
  if (message) return message;
  return "Erro ao processar dados.";
};

const SetupHelper: React.FC<{ mode: AppMode, onClose?: () => void, errorDetail?: string }> = ({ mode, onClose, errorDetail }) => {
    const [copied, setCopied] = useState(false);
    
    // Check if it's specifically a cache error to show targeted advice
    const isCacheError = errorDetail?.includes('schema cache');

    const handleCopy = () => {
        navigator.clipboard.writeText(SQL_SETUP_SCRIPT);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-xl p-6 mb-8 animate-in fade-in slide-in-from-top-4 relative">
            {onClose && (
                <button onClick={onClose} className="absolute top-4 right-4 text-amber-800 dark:text-amber-500 hover:bg-amber-100 dark:hover:bg-amber-900/30 p-1 rounded-full"><CheckCircle className="w-5 h-5" /></button>
            )}
            <div className="flex items-start gap-4">
                <div className="bg-amber-100 dark:bg-amber-900/50 p-3 rounded-full"><Database className="w-6 h-6 text-amber-600 dark:text-amber-500" /></div>
                <div className="flex-1">
                    <h3 className="text-lg font-bold text-amber-800 dark:text-amber-400 mb-2">Correção do Banco de Dados Necessária</h3>
                    
                    {isCacheError ? (
                        <div className="mb-4 bg-amber-100 dark:bg-amber-900/30 p-3 rounded-lg border border-amber-200 dark:border-amber-800/50">
                            <p className="text-amber-800 dark:text-amber-200 font-semibold flex items-center gap-2 text-sm">
                                <RefreshCw className="w-4 h-4" /> Erro de Cache Detectado
                            </p>
                            <p className="text-amber-700 dark:text-amber-300 text-xs mt-1">
                                O Supabase ainda não reconheceu as novas colunas. 
                                <br/>1. Execute o SQL abaixo no <strong>SQL Editor</strong>.
                                <br/>2. Se o erro persistir, vá no painel do Supabase em <strong>Settings {'>'} API</strong> e clique em <strong>Reload Schema Cache</strong>.
                            </p>
                        </div>
                    ) : (
                        <p className="text-amber-700 dark:text-amber-300 text-sm mb-4">
                            Faltam tabelas ou colunas no seu banco de dados (Erro: <em>{errorDetail || 'Estrutura incompleta'}</em>).
                            <br/>Copie e execute o código SQL abaixo no painel do Supabase.
                        </p>
                    )}

                    <div className="relative group">
                        <pre className="bg-slate-900 text-slate-300 p-4 rounded-lg text-xs font-mono overflow-x-auto border border-slate-700 max-h-64 overflow-y-auto custom-scrollbar">{SQL_SETUP_SCRIPT}</pre>
                        <button onClick={handleCopy} className="absolute top-3 right-3 p-2 bg-slate-700 hover:bg-slate-600 text-white rounded-md transition-colors shadow-lg flex items-center gap-2 text-xs font-medium">{copied ? <><Check className="w-3 h-3" /> Copiado</> : <><Copy className="w-3 h-3" /> Copiar SQL</>}</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [appMode, setAppMode] = useState<AppMode>('BOOKS');
  const [books, setBooks] = useState<Book[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(undefined);
  const [viewingItem, setViewingItem] = useState<any>(undefined);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  
  // Filters
  const [filter, setFilter] = useState<string>('ALL');
  const [movieTypeFilter, setMovieTypeFilter] = useState<'ALL' | 'MOVIE' | 'SERIES'>('ALL');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'LIBRARY' | 'AI'>('LIBRARY');
  const [dbError, setDbError] = useState<string | null>(null);
  const [rawErrorDetail, setRawErrorDetail] = useState<string>(''); 
  const [isDarkMode, setIsDarkMode] = useState(true);

  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const initAuth = async () => {
        try {
            const { data: { session }, error } = await supabase.auth.getSession();
            if (session?.user) {
                setCurrentUser({
                    id: session.user.id,
                    name: session.user.user_metadata.name || session.user.email?.split('@')[0] || 'User',
                    email: session.user.email || ''
                });
            }
        } catch (e) {
            console.error("Auth check failed", e);
        } finally {
            setAuthLoading(false);
        }
    };
    initAuth();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setCurrentUser({
            id: session.user.id,
            name: session.user.user_metadata.name || session.user.email?.split('@')[0] || 'User',
            email: session.user.email || ''
        });
      } else {
        setCurrentUser(null);
      }
      setAuthLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchData = async () => {
    if (!currentUser) return;
    setLoadingData(true);
    setDbError(null);
    try {
        if (appMode === 'BOOKS') {
            const { data, error } = await supabase.from('books').select('*').eq('user_id', currentUser.id).order('added_at', { ascending: false });
            if (error) throw error;
            const mappedBooks: Book[] = (data || []).map((b: any) => ({
                id: b.id, title: b.title, author: b.author, publishDate: b.publish_date,
                pageCount: b.page_count, coverUrl: b.cover_url, rating: b.rating,
                synopsis: b.synopsis, status: b.status as BookStatus, readYear: b.read_year || '', addedAt: b.added_at
            }));
            setBooks(mappedBooks);
        } else {
            const { data, error } = await supabase.from('movies').select('*').eq('user_id', currentUser.id).order('added_at', { ascending: false });
            if (error) throw error;
            const mappedMovies: Movie[] = (data || []).map((m: any) => ({
                id: m.id, title: m.title, director: m.director, releaseYear: m.release_year,
                runtime: m.runtime, coverUrl: m.cover_url, rating: m.rating,
                synopsis: m.synopsis, status: m.status as MovieStatus, type: m.type as MovieType || 'MOVIE',
                watchYear: m.watch_year || '', addedAt: m.added_at
            }));
            setMovies(mappedMovies);
        }
    } catch (error: any) {
        console.error('Error fetching data:', error);
        const errMsg = getErrorMessage(error, appMode);
        if (errMsg === 'MISSING_TABLE') {
            setDbError('MISSING_TABLE');
            setRawErrorDetail(error.message || JSON.stringify(error));
        } else {
            setDbError(errMsg);
        }
    } finally {
        setLoadingData(false);
    }
  };

  useEffect(() => {
    if (currentUser) fetchData();
    else { setBooks([]); setMovies([]); }
    setFilter('ALL'); 
    setMovieTypeFilter('ALL');
    setSearchTerm('');
  }, [currentUser, appMode]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
  };

  const handleAddItem = async (data: any): Promise<boolean> => {
    if (!currentUser) return false;
    const table = appMode === 'BOOKS' ? 'books' : 'movies';
    const payload: any = {
        user_id: currentUser.id, title: data.title, cover_url: data.coverUrl,
        rating: data.rating, synopsis: data.synopsis, status: data.status, added_at: Date.now()
    };

    if (appMode === 'BOOKS') {
        payload.author = data.author; payload.publish_date = data.publishDate; payload.page_count = data.pageCount;
        payload.read_year = data.readYear;
    } else {
        payload.director = data.director; payload.release_year = data.releaseYear; payload.runtime = data.runtime;
        payload.type = data.type; payload.watch_year = data.watchYear;
    }

    try {
        const { data: inserted, error } = await supabase.from(table).insert([payload]).select().single();
        if (error) throw error;
        if (appMode === 'BOOKS') {
             const newBook: Book = {
                 id: inserted.id, title: inserted.title, author: inserted.author, publishDate: inserted.publish_date,
                 pageCount: inserted.page_count, coverUrl: inserted.cover_url, rating: inserted.rating, synopsis: inserted.synopsis,
                 status: inserted.status as BookStatus, readYear: inserted.read_year, addedAt: inserted.added_at
             };
             setBooks(prev => [newBook, ...prev]);
        } else {
             const newMovie: Movie = {
                 id: inserted.id, title: inserted.title, director: inserted.director, releaseYear: inserted.release_year,
                 runtime: inserted.runtime, coverUrl: inserted.cover_url, rating: inserted.rating, synopsis: inserted.synopsis,
                 status: inserted.status as MovieStatus, type: inserted.type, watchYear: inserted.watch_year, addedAt: inserted.added_at
             };
             setMovies(prev => [newMovie, ...prev]);
        }
        return true;
    } catch (e: any) {
        const msg = getErrorMessage(e, appMode);
        if (msg === 'MISSING_TABLE') {
             setDbError('MISSING_TABLE');
             setRawErrorDetail(e.message || JSON.stringify(e));
             alert("Erro de estrutura do Banco de Dados. Feche este alerta, veja as instruções de correção no topo da tela e tente novamente.");
        } else {
             alert(`Erro ao adicionar: ${msg}`);
        }
        return false;
    }
  };

  const handleEditItem = async (data: any): Promise<boolean> => {
    if (!editingItem || !currentUser) return false;
    const table = appMode === 'BOOKS' ? 'books' : 'movies';
    const payload: any = {
        title: data.title, cover_url: data.coverUrl, rating: data.rating,
        synopsis: data.synopsis, status: data.status,
    };
    if (appMode === 'BOOKS') {
        payload.author = data.author; payload.publish_date = data.publishDate; payload.page_count = data.pageCount;
        payload.read_year = data.readYear;
    } else {
        payload.director = data.director; payload.release_year = data.releaseYear; payload.runtime = data.runtime;
        payload.type = data.type; payload.watch_year = data.watchYear;
    }

    try {
        const { error } = await supabase.from(table).update(payload).eq('id', editingItem.id).eq('user_id', currentUser.id);
        if (error) throw error;
        if (appMode === 'BOOKS') {
            const updatedBook = { ...editingItem, ...data };
            setBooks(prev => prev.map(b => b.id === editingItem.id ? updatedBook : b));
        } else {
            const updatedMovie = { ...editingItem, ...data };
            setMovies(prev => prev.map(m => m.id === editingItem.id ? updatedMovie : m));
        }
        setEditingItem(undefined);
        return true;
    } catch (e: any) {
        const msg = getErrorMessage(e, appMode);
        if (msg === 'MISSING_TABLE') {
             setDbError('MISSING_TABLE');
             setRawErrorDetail(e.message || JSON.stringify(e));
             alert("Erro de estrutura do Banco de Dados. Feche este alerta, veja as instruções de correção no topo da tela e tente novamente.");
        } else {
             alert(`Erro ao atualizar: ${msg}`);
        }
        return false;
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm('Tem certeza?')) return;
    const table = appMode === 'BOOKS' ? 'books' : 'movies';
    try {
        const { error } = await supabase.from(table).delete().eq('id', id).eq('user_id', currentUser.id);
        if (error) throw error;
        if (appMode === 'BOOKS') setBooks(prev => prev.filter(b => b.id !== id));
        else setMovies(prev => prev.filter(m => m.id !== id));
    } catch (e: any) {
        alert(`Erro ao apagar: ${getErrorMessage(e, appMode)}`);
    }
  };

  const handleBatchImport = async (imported: BookFormData[]) => {
      if (!currentUser || appMode !== 'BOOKS') return;
      const baseTime = Date.now();
      const payload = imported.map((book, i) => ({
        user_id: currentUser.id, title: book.title, author: book.author, publish_date: book.publishDate,
        page_count: book.pageCount, cover_url: book.coverUrl, rating: book.rating, synopsis: book.synopsis,
        status: book.status, read_year: book.readYear, added_at: baseTime + i
      }));
      try {
         const { error } = await supabase.from('books').insert(payload);
         if (error) throw error;
         fetchData();
      } catch (e: any) {
         const msg = getErrorMessage(e, appMode);
         if (msg === 'MISSING_TABLE') {
             setDbError('MISSING_TABLE');
             setRawErrorDetail(e.message || JSON.stringify(e));
         } else {
             alert(`Erro na importação: ${msg}`);
         }
      }
  };

  const filteredItems = useMemo(() => {
    const list = appMode === 'BOOKS' ? books : movies;
    return list.filter((item: any) => {
        const matchesFilter = filter === 'ALL' || item.status === filter;
        const matchesType = appMode === 'BOOKS' || movieTypeFilter === 'ALL' || item.type === movieTypeFilter;
        const searchTarget = appMode === 'BOOKS' ? item.author : item.director;
        const matchesSearch = item.title.toLowerCase().includes(searchTerm.toLowerCase()) || searchTarget.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesFilter && matchesSearch && matchesType;
    }).sort((a: any, b: any) => b.addedAt - a.addedAt);
  }, [books, movies, filter, movieTypeFilter, searchTerm, appMode]);

  const stats = useMemo(() => {
    const list = appMode === 'BOOKS' ? books : movies;
    const total = list.length;
    let s1 = 0, s2 = 0, s3 = 0;
    if (appMode === 'BOOKS') {
        s1 = books.filter(b => b.status === BookStatus.READ).length;
        s2 = books.filter(b => b.status === BookStatus.READING).length;
        s3 = books.filter(b => b.status === BookStatus.TO_READ).length;
    } else {
        s1 = movies.filter(m => m.status === MovieStatus.WATCHED).length;
        s2 = movies.filter(m => m.status === MovieStatus.WATCHING).length;
        s3 = movies.filter(m => m.status === MovieStatus.TO_WATCH).length;
    }
    return { total, s1, s2, s3 };
  }, [books, movies, appMode]);

  const chartData = [
    { name: 'Concluídos', value: stats.s1, color: '#10b981' },
    { name: 'Em Progresso', value: stats.s2, color: appMode === 'BOOKS' ? '#f59e0b' : '#9333ea' },
    { name: 'Fila', value: stats.s3, color: '#64748b' },
  ].filter(d => d.value > 0);

  const SecondaryIcon = appMode === 'BOOKS' ? Library : Film;

  if (authLoading) return <div className="min-h-screen flex justify-center items-center bg-slate-50 dark:bg-slate-950"><Loader2 className="animate-spin" /></div>;
  if (!currentUser) return <AuthPage onLogin={() => {}} />;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-20 transition-colors duration-300">
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto flex">
              <button onClick={() => setAppMode('BOOKS')} className={`flex-1 py-4 flex items-center justify-center gap-2 font-semibold text-lg transition-colors border-b-2 ${appMode === 'BOOKS' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-slate-500 hover:text-indigo-600 hover:bg-slate-50 dark:hover:bg-slate-800'}`}><BookOpen className="w-5 h-5" /> Livros</button>
              <button onClick={() => setAppMode('MOVIES')} className={`flex-1 py-4 flex items-center justify-center gap-2 font-semibold text-lg transition-colors border-b-2 ${appMode === 'MOVIES' ? 'border-rose-600 text-rose-600 dark:text-rose-400' : 'border-transparent text-slate-500 hover:text-rose-600 hover:bg-slate-50 dark:hover:bg-slate-800'}`}><Film className="w-5 h-5" /> Filmes & Séries</button>
          </div>
      </div>
      <nav className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between h-auto sm:h-16 items-center py-2 sm:py-0 gap-3">
            <div className="flex items-center gap-2">
              <div className={`p-2 rounded-lg ${appMode === 'BOOKS' ? 'bg-indigo-600' : 'bg-rose-600'}`}><SecondaryIcon className="w-6 h-6 text-white" /></div>
              <h1 className={`text-xl font-bold bg-gradient-to-r bg-clip-text text-transparent ${appMode === 'BOOKS' ? 'from-indigo-700 to-indigo-500' : 'from-rose-700 to-rose-500'}`}>BiblioTech</h1>
            </div>
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                <button onClick={() => setActiveTab('LIBRARY')} className={`px-4 py-1.5 rounded-lg text-sm font-medium flex gap-2 items-center ${activeTab === 'LIBRARY' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500'}`}><SecondaryIcon className="w-4 h-4" /> Minha Coleção</button>
                <button onClick={() => setActiveTab('AI')} className={`px-4 py-1.5 rounded-lg text-sm font-medium flex gap-2 items-center ${activeTab === 'AI' ? 'bg-white dark:bg-slate-700 shadow-sm' : 'text-slate-500'}`}><Sparkles className="w-4 h-4" /> IA Discovery</button>
            </div>
            <div className="flex items-center gap-2">
               {appMode === 'BOOKS' && <CSVImporter onImport={handleBatchImport} />}
               <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg">{isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}</button>
               <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-red-500 rounded-lg"><LogOut className="w-5 h-5" /></button>
               <button onClick={() => { setEditingItem(undefined); setIsModalOpen(true); }} className={`${appMode === 'BOOKS' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-rose-600 hover:bg-rose-700'} text-white px-3 py-2 rounded-lg font-medium text-sm flex items-center gap-2`}><Plus className="w-4 h-4" /> Adicionar</button>
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {(dbError === 'MISSING_TABLE' || showSetup) && <SetupHelper mode={appMode} onClose={() => { setShowSetup(false); setDbError(null); }} errorDetail={rawErrorDetail} />}
        {dbError && dbError !== 'MISSING_TABLE' && (<div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 rounded-xl p-4 text-red-700 dark:text-red-400 flex gap-3"><AlertTriangle className="w-6 h-6" /> <p>{dbError}</p></div>)}
        {activeTab === 'AI' ? (<AISearch mode={appMode} onAdd={(item) => { handleAddItem(item); alert('Adicionado à coleção!'); }} />) : (
            <>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8 animate-in fade-in slide-in-from-bottom-2">
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                        <h2 className="text-lg font-semibold dark:text-white flex items-center gap-2"><BarChart3 className={`w-5 h-5 ${appMode === 'BOOKS' ? 'text-indigo-500' : 'text-rose-500'}`}/> Progresso</h2>
                        <div className="flex items-center gap-4">
                            <div className="w-32 h-32 relative">
                                {stats.total > 0 ? (<ResponsiveContainer><PieChart><Pie data={chartData} innerRadius={35} outerRadius={55} paddingAngle={5} dataKey="value"><Cell /><Cell /><Cell /></Pie><Tooltip /></PieChart></ResponsiveContainer>) : (<div className="w-full h-full rounded-full border-4 border-slate-100 dark:border-slate-800 flex items-center justify-center text-xs text-slate-300">Vazio</div>)}
                                <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none"><span className="text-xl font-bold dark:text-white">{stats.total}</span></div>
                            </div>
                            <div className="flex-1 space-y-3 text-sm">
                                <div className="flex justify-between"><span>Concluídos</span> <span className="font-bold dark:text-white">{stats.s1}</span></div>
                                <div className="flex justify-between"><span>Em andamento</span> <span className="font-bold dark:text-white">{stats.s2}</span></div>
                                <div className="flex justify-between"><span>Fila</span> <span className="font-bold dark:text-white">{stats.s3}</span></div>
                            </div>
                        </div>
                    </div>
                    <div className="lg:col-span-2 space-y-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                            <input type="text" placeholder={`Buscar ${appMode === 'BOOKS' ? 'título ou autor' : 'título ou diretor'}...`} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white" />
                        </div>
                        
                        {appMode === 'MOVIES' && (
                             <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl mb-2">
                                <button onClick={() => setMovieTypeFilter('ALL')} className={`flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 ${movieTypeFilter === 'ALL' ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-800 dark:text-white' : 'text-slate-500'}`}><LayoutGrid className="w-4 h-4"/> Todos</button>
                                <button onClick={() => setMovieTypeFilter('MOVIE')} className={`flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 ${movieTypeFilter === 'MOVIE' ? 'bg-white dark:bg-slate-700 shadow-sm text-rose-600 dark:text-rose-400' : 'text-slate-500'}`}><Film className="w-4 h-4"/> Filmes</button>
                                <button onClick={() => setMovieTypeFilter('SERIES')} className={`flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 ${movieTypeFilter === 'SERIES' ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-slate-500'}`}><Tv className="w-4 h-4"/> Séries</button>
                             </div>
                        )}

                        <div className="bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap gap-1">
                            <button onClick={() => setFilter('ALL')} className={`flex-1 py-2 rounded-lg text-sm font-medium ${filter === 'ALL' ? 'bg-slate-100 dark:bg-slate-800' : ''}`}>Todos</button>
                            {appMode === 'BOOKS' ? (
                                <>
                                    <button onClick={() => setFilter(BookStatus.READ)} className={`flex-1 py-2 rounded-lg text-sm font-medium ${filter === BookStatus.READ ? 'bg-emerald-50 text-emerald-700' : ''}`}>Lidos</button>
                                    <button onClick={() => setFilter(BookStatus.READING)} className={`flex-1 py-2 rounded-lg text-sm font-medium ${filter === BookStatus.READING ? 'bg-amber-50 text-amber-700' : ''}`}>Lendo</button>
                                    <button onClick={() => setFilter(BookStatus.TO_READ)} className={`flex-1 py-2 rounded-lg text-sm font-medium ${filter === BookStatus.TO_READ ? 'bg-slate-100 text-slate-700' : ''}`}>Por Ler</button>
                                </>
                            ) : (
                                <>
                                    <button onClick={() => setFilter(MovieStatus.WATCHED)} className={`flex-1 py-2 rounded-lg text-sm font-medium ${filter === MovieStatus.WATCHED ? 'bg-rose-50 text-rose-700' : ''}`}>Assistidos</button>
                                    <button onClick={() => setFilter(MovieStatus.WATCHING)} className={`flex-1 py-2 rounded-lg text-sm font-medium ${filter === MovieStatus.WATCHING ? 'bg-purple-50 text-purple-700' : ''}`}>Assistindo</button>
                                    <button onClick={() => setFilter(MovieStatus.TO_WATCH)} className={`flex-1 py-2 rounded-lg text-sm font-medium ${filter === MovieStatus.TO_WATCH ? 'bg-slate-100 text-slate-700' : ''}`}>Para Ver</button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
                {loadingData ? <div className="flex justify-center py-20"><Loader2 className="animate-spin" /></div> : filteredItems.length > 0 ? (
                    /* Reduced grid card size by increasing columns */
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 animate-in fade-in slide-in-from-bottom-4">
                        {filteredItems.map((item: any) => (
                            appMode === 'BOOKS' 
                                ? <BookCard key={item.id} book={item} onEdit={(b) => { setEditingItem(b); setIsModalOpen(true); }} onDelete={handleDeleteItem} onView={(b) => { setViewingItem(b); setIsDetailsOpen(true); }} />
                                : <MovieCard key={item.id} movie={item} onEdit={(m) => { setEditingItem(m); setIsModalOpen(true); }} onDelete={handleDeleteItem} onView={(m) => { setViewingItem(m); setIsDetailsOpen(true); }} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800">
                        <SecondaryIcon className={`w-16 h-16 mx-auto mb-4 ${appMode === 'BOOKS' ? 'text-indigo-200' : 'text-rose-200'}`} />
                        <h3 className="text-lg font-medium dark:text-white">Nenhum item encontrado</h3>
                        <p className="text-slate-500 mb-6">
                            {movieTypeFilter !== 'ALL' 
                                ? `Nenhuma ${movieTypeFilter === 'MOVIE' ? 'filme' : 'série'} encontrada nesta categoria.` 
                                : `Comece adicionando seu primeiro ${appMode === 'BOOKS' ? 'livro' : 'filme'}!`
                            }
                        </p>
                        {dbError !== 'MISSING_TABLE' && (<button onClick={() => setIsModalOpen(true)} className={`${appMode === 'BOOKS' ? 'text-indigo-600' : 'text-rose-600'} font-medium hover:underline`}>Adicionar manualmente</button>)}
                    </div>
                )}
            </>
        )}
      </main>
      {appMode === 'BOOKS' ? (
        <>
            <BookForm isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSubmit={editingItem ? handleEditItem : handleAddItem} initialData={editingItem} />
            <BookDetailsModal 
                isOpen={isDetailsOpen} 
                onClose={() => setIsDetailsOpen(false)} 
                book={viewingItem} 
                onEdit={(b) => { setEditingItem(b); setIsDetailsOpen(false); setIsModalOpen(true); }}
                onDelete={(id) => { handleDeleteItem(id); setIsDetailsOpen(false); }}
            />
        </>
      ) : (
        <>
            <MovieForm isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSubmit={editingItem ? handleEditItem : handleAddItem} initialData={editingItem} />
            <MovieDetailsModal 
                isOpen={isDetailsOpen} 
                onClose={() => setIsDetailsOpen(false)} 
                movie={viewingItem} 
                onEdit={(m) => { setEditingItem(m); setIsDetailsOpen(false); setIsModalOpen(true); }}
                onDelete={(id) => { handleDeleteItem(id); setIsDetailsOpen(false); }}
            />
        </>
      )}
    </div>
  );
};

export default App;