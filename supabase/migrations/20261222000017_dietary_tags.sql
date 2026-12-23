-- "Opções sem glúten" and "Opções sem lactose" follow "Chás".
update public.tags set position = position + 2
  where kind <> 'prato' and position > (select position from public.tags where slug = 'chas');
insert into public.tags (slug, label, position, kind)
select v.slug, v.label, t.position + v.step, 'item'
from (values
  ('opcoes-sem-gluten', 'Opções sem glúten', 1),
  ('opcoes-sem-lactose', 'Opções sem lactose', 2)
) as v (slug, label, step)
join public.tags t on t.slug = 'chas'
-- A reviewer may already have typed one of them.
on conflict (slug) do update
  set label = excluded.label, position = excluded.position, kind = 'item',
      active = true, rejected = false;
