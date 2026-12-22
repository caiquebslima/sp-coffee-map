-- Audaz Coffee is only in Bom Retiro. Marked closed, not deleted, so nothing that points at it breaks.
update public.places set status = 'closed' where import_key = 'Audaz Coffee|Vila Buarque';
