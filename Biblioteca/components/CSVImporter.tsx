import React, { useRef, useState } from 'react';
import { Upload, FileUp, Loader2, HelpCircle } from 'lucide-react';
import { BookFormData, BookStatus } from '../types';

interface CSVImporterProps {
  onImport: (books: BookFormData[]) => Promise<void>;
}

const CSVImporter: React.FC<CSVImporterProps> = ({ onImport }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const parseCSVLine = (text: string) => {
    const result = [];
    let cell = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (inQuotes) {
        if (char === '"') {
          if (i + 1 < text.length && text[i + 1] === '"') {
            cell += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          cell += char;
        }
      } else {
        if (char === '"') {
          inQuotes = true;
        } else if (char === ',') {
          result.push(cell.trim());
          cell = '';
        } else {
          cell += char;
        }
      }
    }
    result.push(cell.trim());
    return result;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    const reader = new FileReader();
    
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
        if (lines.length === 0) throw new Error("O arquivo está vazio.");

        const headerLine = lines[0].replace(/^\ufeff/, '').trim();
        const headerCols = parseCSVLine(headerLine.toLowerCase());
        
        let titleIdx = -1;
        let authorIdx = -1;
        let dateIdx = -1;
        let pageIdx = -1;
        let ratingIdx = -1;
        let statusIdx = -1;
        let synopsisIdx = -1;
        let readYearIdx = -1;
        let startIndex = 0;

        const knownKeywords = ['title', 'título', 'titulo', 'book', 'livro', 'author', 'autor', 'name', 'nome'];
        const hasHeader = headerCols.some(col => knownKeywords.some(k => col.includes(k)));

        if (hasHeader) {
            startIndex = 1;
            titleIdx = headerCols.findIndex(c => c.includes('title') || c.includes('título') || c.includes('titulo') || c.includes('book') || c.includes('livro'));
            authorIdx = headerCols.findIndex(c => c.includes('author') || c.includes('autor'));
            dateIdx = headerCols.findIndex(c => c.includes('date') || c.includes('data') || c.includes('year') || c.includes('ano') || c.includes('published'));
            pageIdx = headerCols.findIndex(c => c.includes('page') || c.includes('página') || c.includes('pagina'));
            ratingIdx = headerCols.findIndex(c => c.includes('rating') || c.includes('nota') || c.includes('stars') || c.includes('my rating'));
            statusIdx = headerCols.findIndex(c => c.includes('status') || c.includes('shelf') || c.includes('estante') || c.includes('exclusive shelf'));
            synopsisIdx = headerCols.findIndex(c => c.includes('synopsis') || c.includes('sinopse') || c.includes('review') || c.includes('resumo'));
            readYearIdx = headerCols.findIndex(c => c.includes('read at') || c.includes('date read') || c.includes('read year') || c.includes('lido em') || c.includes('ano leitura'));
        } else {
            titleIdx = 0; authorIdx = 1; dateIdx = 2; pageIdx = 3; ratingIdx = 4; statusIdx = 5; synopsisIdx = 6;
        }

        const books: BookFormData[] = [];

        for (let i = startIndex; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          const cols = parseCSVLine(line);
          const getCol = (idx: number) => (idx !== -1 && idx < cols.length) ? cols[idx].replace(/^"|"$/g, '').trim() : '';

          const title = getCol(titleIdx) || (titleIdx === -1 && cols.length > 0 ? cols[0] : 'Sem Título');
          const author = getCol(authorIdx) || (authorIdx === -1 && cols.length > 1 ? cols[1] : 'Desconhecido');
          
          if ((!title || title === 'Sem Título') && (!author || author === 'Desconhecido')) continue;

          const publishDate = getCol(dateIdx);
          const pageCount = parseInt(getCol(pageIdx).replace(/\D/g, '') || '0');
          const rating = parseFloat(getCol(ratingIdx).replace(/[^\d.]/g, '') || '0');
          
          let statusStr = getCol(statusIdx).toLowerCase();
          let status = BookStatus.TO_READ;
          if (statusStr.includes('lido') || statusStr.includes('read')) status = BookStatus.READ;
          else if (statusStr.includes('lendo') || statusStr.includes('reading') || statusStr.includes('current')) status = BookStatus.READING;

          const synopsis = getCol(synopsisIdx);
          const readDateStr = getCol(readYearIdx);
          // Try to extract year if it's a date
          let readYear = '';
          if (readDateStr) {
             const yearMatch = readDateStr.match(/\d{4}/);
             if (yearMatch) readYear = yearMatch[0];
          }

          books.push({
            title, author, publishDate, pageCount,
            rating: isNaN(rating) ? 0 : rating,
            status, synopsis, readYear, coverUrl: ''
          });
        }

        if (books.length > 0) {
          await onImport(books);
          alert(`${books.length} livros importados com sucesso!`);
        } else {
            alert('Nenhum livro válido encontrado. Verifique se o arquivo CSV tem colunas de Título/Book e Autor.');
        }

      } catch (err: any) {
        console.error("Import error details:", err);
        alert(`Erro ao importar: ${err.message || "Erro desconhecido"}`);
      } finally {
        setIsImporting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="relative group">
        <input type="file" ref={fileInputRef} className="hidden" accept=".csv" onChange={handleFileChange} />
        <button onClick={handleButtonClick} disabled={isImporting} className="p-2 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-2" title="Importar CSV">
            {isImporting ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileUp className="w-5 h-5" />}
            <span className="hidden lg:inline text-sm font-medium">Importar CSV</span>
        </button>
        <div className="absolute right-0 top-full mt-2 w-64 p-3 bg-slate-800 text-slate-200 text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-xl border border-slate-700">
            <div className="font-bold mb-1 flex items-center gap-1"><HelpCircle className="w-3 h-3"/> Importação Inteligente:</div>
            Suporta Goodreads, Skoob e arquivos CSV genéricos.
        </div>
    </div>
  );
};

export default CSVImporter;