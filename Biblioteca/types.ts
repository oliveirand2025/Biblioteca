export type AppMode = 'BOOKS' | 'MOVIES';

export enum BookStatus {
  READ = 'Lido',
  TO_READ = 'Por Ler',
  READING = 'Lendo'
}

export enum MovieStatus {
  WATCHED = 'Assistido',
  TO_WATCH = 'Para Assistir',
  WATCHING = 'Assistindo'
}

export type MovieType = 'MOVIE' | 'SERIES';

export interface Book {
  id: string;
  title: string;
  author: string;
  publishDate: string;
  pageCount: number;
  coverUrl: string;
  rating: number; // 0 to 10
  synopsis: string;
  status: BookStatus;
  readYear: string; // New field
  addedAt: number;
}

export interface Movie {
  id: string;
  title: string;
  director: string; // Or Creator for series
  releaseYear: string;
  runtime: number; // in minutes
  coverUrl: string;
  rating: number; // 0 to 10
  synopsis: string;
  status: MovieStatus;
  type: MovieType;
  watchYear: string; // New field
  addedAt: number;
}

export interface BookFormData {
  title: string;
  author: string;
  publishDate: string;
  pageCount: number;
  coverUrl: string;
  rating: number;
  synopsis: string;
  status: BookStatus;
  readYear: string;
}

export interface MovieFormData {
  title: string;
  director: string;
  releaseYear: string;
  runtime: number;
  coverUrl: string;
  rating: number;
  synopsis: string;
  status: MovieStatus;
  type: MovieType;
  watchYear: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
}