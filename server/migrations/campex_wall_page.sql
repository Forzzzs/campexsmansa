-- Public feed only. Keep moderator reads and writes on campex_wall_v1.
create index if not exists wall_public_order
  on campex_wall.cards (created_at desc, id desc) where not hidden;

create or replace function public.campex_wall_read_v2(op text, args jsonb)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  payload jsonb;
  after_time timestamptz := (args->>'afterTime')::timestamptz;
  after_id uuid := (args->>'afterId')::uuid;
  campus text := nullif(lower(args->>'school'),'');
begin
  if not exists(select 1 from campex_wall.keys) then
    raise insufficient_privilege;
  end if;
  if op = 'photoVisible' then
    return jsonb_build_object('visible', exists(
      select 1 from campex_wall.cards where id=(args->>'id')::uuid and has_photo and not hidden
    ));
  end if;
  if op <> 'page' or op is null then raise invalid_parameter_value; end if;

  -- The extra ID indicates whether to show "more". Count likes only on the page.
  with candidates as materialized (
    select c.id,c.created_at from campex_wall.cards c
    where not c.hidden and (campus is null or lower(c.school)=campus)
      and (after_id is null or (c.created_at,c.id)<(after_time,after_id))
    order by c.created_at desc,c.id desc limit 21
  ), page as (
    select * from candidates order by created_at desc,id desc limit 20
  ), cards as (
    select c.id,c.author,c.school,c.message,c.color,c.sticker,c.created_at,c.hidden,
      c.has_photo as photo,l.likes,l.liked
    from page p join campex_wall.cards c on c.id=p.id
    cross join lateral (
      select count(*) as likes,coalesce(bool_or(device=args->>'device'),false) as liked
      from campex_wall.likes where card_id=p.id
    ) l
  )
  select jsonb_build_object('rows',coalesce(jsonb_agg(to_jsonb(c) order by c.created_at desc,c.id desc),'[]'::jsonb),
    'more',(select count(*)>20 from candidates)) into payload from cards c;
  return payload;
end $$;
revoke execute on function public.campex_wall_read_v2(text,jsonb) from public,anon,authenticated;
grant execute on function public.campex_wall_read_v2(text,jsonb) to anon;
