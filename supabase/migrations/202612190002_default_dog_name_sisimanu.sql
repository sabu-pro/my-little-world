alter table public.dogs
  alter column name set default 'Sisimanu';

update public.dogs
set name = 'Sisimanu',
    updated_at = now()
where name = 'Mochi';
