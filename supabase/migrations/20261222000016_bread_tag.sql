-- "Pães" follows "Doces".
update public.tags set position = position + 1
  where kind <> 'prato' and position > (select position from public.tags where slug = 'doces');
insert into public.tags (slug, label, position, kind)
select 'paes', 'Pães', position + 1, 'item' from public.tags where slug = 'doces'
-- A reviewer may already have typed it.
on conflict (slug) do update
  set label = excluded.label, position = excluded.position, kind = 'item',
      active = true, rejected = false;
