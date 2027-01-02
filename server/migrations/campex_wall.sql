-- Register the SHA-256 digest of CAMPEX_WALL_SECRET separately before use.
-- The API role needs the Vercel-only header for every operation, including reads.
create schema campex_wall;
revoke all on schema campex_wall from public, anon, authenticated;
grant usage on schema campex_wall to anon;

create table campex_wall.keys (digest bytea primary key check (octet_length(digest) = 32));
alter table campex_wall.keys enable row level security;
revoke all on campex_wall.keys from public, anon, authenticated;
grant select on campex_wall.keys to anon;
create policy matching_key on campex_wall.keys for select to anon using (
  digest = sha256(convert_to(current_setting('request.headers',true)::json->>'x-campex-key','UTF8'))
);

create table campex_wall.cards (
  id uuid primary key,
  author text not null check (length(author) between 1 and 32),
  school text not null check (length(school)<=42),
  message text not null check (length(message) between 1 and 250),
  color smallint not null check (color between 0 and 5),
  sticker smallint not null check (sticker between 0 and 5),
  created_at timestamptz not null default now(),
  hidden boolean not null default false,
  small_photo bytea check (octet_length(small_photo)<=24576),
  full_photo bytea check (octet_length(full_photo)<=122880),
  has_photo boolean generated always as (small_photo is not null) stored,
  check ((small_photo is null) = (full_photo is null))
);
create index wall_latest on campex_wall.cards(created_at desc);
create table campex_wall.likes (
  card_id uuid references campex_wall.cards on delete cascade,
  device text check (length(device)=32),
  primary key(card_id,device)
);
create table campex_wall.sessions (sid text primary key, expires timestamptz not null);
create table campex_wall.map (singleton boolean primary key check (singleton), opened boolean not null);
insert into campex_wall.map values(true,false);
do $$
declare t text;
begin
  foreach t in array array['cards','likes','sessions','map'] loop
    execute format('alter table campex_wall.%I enable row level security',t);
    execute format('revoke all on campex_wall.%I from public, anon, authenticated',t);
    execute format('create policy server_only on campex_wall.%I to anon using (exists (select 1 from campex_wall.keys)) with check (exists (select 1 from campex_wall.keys))',t);
  end loop;
end $$;
grant select,insert,update,delete on campex_wall.cards to anon;
grant select,insert,delete on campex_wall.likes,campex_wall.sessions to anon;
grant select,update on campex_wall.map to anon;

create function public.campex_wall_v1(op text, args jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  cid uuid := (args->>'id')::uuid;
  device_id text := args->>'device';
  is_admin boolean := false;
  result jsonb;
begin
  if not exists(select 1 from campex_wall.keys) then
    raise insufficient_privilege;
  end if;
  if args->>'sid' is not null then
    is_admin := exists(select 1 from campex_wall.sessions where sid=args->>'sid' and expires>now());
  end if;
  if (op in ('hide','show','delete','setDenah') or (args->>'admin')::boolean is true) and not is_admin then
    return '{"status":401}';
  end if;
  case op
    when 'login' then
      delete from campex_wall.sessions where expires<=now();
      insert into campex_wall.sessions values(args->>'newSid', now()+interval '8 hours');
    when 'logout' then
      delete from campex_wall.sessions where sid=args->>'sid';
    when 'setDenah' then
      update campex_wall.map set opened=(args->>'open')::boolean where singleton=true;
    when 'denah' then
      return (select jsonb_build_object('open',opened) from campex_wall.map);
    when 'list' then
      select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc,r.id),'[]') into result from (
        select c.id,c.author,c.school,c.message,c.color,c.sticker,c.created_at,c.hidden,c.has_photo as photo,
          count(l.device) as likes,coalesce(bool_or(l.device=device_id),false) as liked
        from campex_wall.cards c left join campex_wall.likes l on c.id=l.card_id
        where not c.hidden or (is_admin and (args->>'admin')::boolean)
        group by c.id
      ) r;
      return jsonb_build_object('rows',result);
    when 'photo' then
      select jsonb_build_object('photo',encode(case when (args->>'large')::boolean then full_photo else small_photo end,'base64'))
        into result from campex_wall.cards where id=cid and has_photo and (not hidden or is_admin);
      return coalesce(result,'{"status":404}');
    when 'post' then
      insert into campex_wall.cards(id,author,school,message,color,sticker,small_photo,full_photo)
        values(cid,args->>'author',args->>'school',args->>'message',(args->>'color')::smallint,(args->>'sticker')::smallint,
          decode(args->>'small','base64'),decode(args->>'full','base64'));
    when 'like' then
      perform 1 from campex_wall.cards where id=cid and not hidden for share;
      if not found then return '{"status":404}'; end if;
      if (args->>'want')::boolean then
        insert into campex_wall.likes values(cid,device_id) on conflict do nothing;
      else
        delete from campex_wall.likes where card_id=cid and device=device_id;
      end if;
    when 'hide','show' then
      update campex_wall.cards set hidden=(op='hide') where id=cid;
      if not found then return '{"status":404}'; end if;
    when 'delete' then
      delete from campex_wall.cards where id=cid;
      if not found then return '{"status":404}'; end if;
    else raise invalid_parameter_value;
  end case;
  return '{"ok":true}';
end $$;
revoke execute on function public.campex_wall_v1(text,jsonb) from public,anon,authenticated;
grant execute on function public.campex_wall_v1(text,jsonb) to anon;
