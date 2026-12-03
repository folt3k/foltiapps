alter table expenser_budget add column created_at timestamp(6) with time zone;

update expenser_budget t
set created_at = now() - (o.cnt - o.rn + 1) * interval '1 millisecond'
from (
  select id, row_number() over (order by id) as rn, count(*) over () as cnt
  from expenser_budget
) o
where t.id = o.id;

alter table expenser_budget alter column created_at set not null;

alter table expenser_item add column created_at timestamp(6) with time zone;

update expenser_item t
set created_at = now() - (o.cnt - o.rn + 1) * interval '1 millisecond'
from (
  select id, row_number() over (order by id) as rn, count(*) over () as cnt
  from expenser_item
) o
where t.id = o.id;

alter table expenser_item alter column created_at set not null;

alter table home_budget_period add column created_at timestamp(6) with time zone;

update home_budget_period t
set created_at = now() - (o.cnt - o.rn + 1) * interval '1 millisecond'
from (
  select id, row_number() over (order by id) as rn, count(*) over () as cnt
  from home_budget_period
) o
where t.id = o.id;

alter table home_budget_period alter column created_at set not null;

alter table home_budget_item add column created_at timestamp(6) with time zone;

update home_budget_item t
set created_at = now() - (o.cnt - o.rn + 1) * interval '1 millisecond'
from (
  select id, row_number() over (order by id) as rn, count(*) over () as cnt
  from home_budget_item
) o
where t.id = o.id;

alter table home_budget_item alter column created_at set not null;

alter table shopping_list_item add column created_at timestamp(6) with time zone;

update shopping_list_item t
set created_at = now() - (o.cnt - o.rn + 1) * interval '1 millisecond'
from (
  select id, row_number() over (order by id) as rn, count(*) over () as cnt
  from shopping_list_item
) o
where t.id = o.id;

alter table shopping_list_item alter column created_at set not null;

alter table todo_section add column created_at timestamp(6) with time zone;

update todo_section t
set created_at = now() - (o.cnt - o.rn + 1) * interval '1 millisecond'
from (
  select id, row_number() over (order by id) as rn, count(*) over () as cnt
  from todo_section
) o
where t.id = o.id;

alter table todo_section alter column created_at set not null;

alter table todo_task add column created_at timestamp(6) with time zone;

update todo_task t
set created_at = now() - (o.cnt - o.rn + 1) * interval '1 millisecond'
from (
  select id, row_number() over (order by id) as rn, count(*) over () as cnt
  from todo_task
) o
where t.id = o.id;

alter table todo_task alter column created_at set not null;

alter table users add column created_at timestamp(6) with time zone;

update users t
set created_at = now() - (o.cnt - o.rn + 1) * interval '1 millisecond'
from (
  select id, row_number() over (order by id) as rn, count(*) over () as cnt
  from users
) o
where t.id = o.id;

alter table users alter column created_at set not null;

create index idx_shopping_list_item_family_created on shopping_list_item (family_id, created_at);
create index idx_todo_section_family_created on todo_section (family_id, created_at);
create index idx_expenser_item_family_created on expenser_item (family_id, created_at);
create index idx_home_budget_item_period_created on home_budget_item (period_id, created_at);
