import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://qucbeikfqzeqxahhfdbo.supabase.co';
// Note: Ensure this is the correct ANON key (starts with eyJ...). 
// If connection fails, check if this is a publishable key or the actual anon key from Supabase settings.
const SUPABASE_ANON_KEY = 'sb_publishable_yhg2Qu9vdRO2QE1EutAlUA_ym9OM9iW';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    // Alterado para sessionStorage.
    // Isso garante que a sessão persista apenas enquanto a aba/janela estiver aberta.
    // Ao fechar o navegador, a sessão é destruída, forçando o login no próximo acesso.
    storage: window.sessionStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});