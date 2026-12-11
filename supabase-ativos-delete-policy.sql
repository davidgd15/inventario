-- Permite que apenas a equipe de TI exclua ativos pelo Inventário.
-- Execute no SQL Editor do projeto Supabase compartilhado.
drop policy if exists "ativos_delete_equipe_ti" on public.ativos;

create policy "ativos_delete_equipe_ti"
on public.ativos
for delete
to anon, authenticated
using (
  lower(btrim(auth.jwt() ->> 'email')) in (
    'david@netz.com',
    'matheus@netz.com'
  )
);
