-- "Comida" and "Sanduíches" follow "Doces"; "Espaço pra sentar" follows "Tomadas".
update public.tags set position = position + 2
  where kind <> 'prato' and position > (select position from public.tags where slug = 'doces');
update public.tags set position = position + 1
  where kind <> 'prato' and position > (select position from public.tags where slug = 'tomadas');
insert into public.tags (slug, label, position, kind)
select v.slug, v.label, t.position + v.step, v.kind
from (values
  ('comida', 'Comida', 'doces', 1, 'item'),
  ('sanduiches', 'Sanduíches', 'doces', 2, 'item'),
  ('espaco-pra-sentar', 'Espaço pra sentar', 'tomadas', 1, 'lugar')
) as v (slug, label, after, step, kind)
join public.tags t on t.slug = v.after
-- A reviewer may already have typed one of them.
on conflict (slug) do update
  set label = excluded.label, position = excluded.position, kind = excluded.kind,
      active = true, rejected = false;
