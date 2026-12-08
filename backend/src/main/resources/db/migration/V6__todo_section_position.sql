alter table todo_section add column if not exists position integer;

update todo_section t
set position = o.rn - 1
from (
  select id, row_number() over (partition by family_id order by created_at, id) as rn
  from todo_section
) o
where t.id = o.id;

alter table todo_section alter column position set not null;
alter table todo_section alter column position set default 0;
