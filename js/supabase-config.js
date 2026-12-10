// Cole aqui as chaves do seu projeto no Supabase (Settings > API)
const SUPABASE_URL = 'https://gpglfkrpgdlfjavohmnq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdwZ2xma3JwZ2RsZmphdm9obW5xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MDEwNzMsImV4cCI6MjExMjQ3NzA3M30.2WNWQ-03GDRi4jmTQSNn9VQuDL9YxeBx_Dh9opQVn28';

if (window.supabase && !SUPABASE_URL.includes('Livia Nicoly - Portifólio')) {
  window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}