-- Only the trusted token exchange may register short-lived server keys.
alter table campex_wall.keys add column expires timestamptz;
alter policy matching_key on campex_wall.keys using (
  digest = (select sha256(convert_to(current_setting('request.headers',true)::json->>'x-campex-key','UTF8')))
  and (expires is null or expires>now())
);
grant usage on schema campex_wall to service_role;
grant select,insert,delete on campex_wall.keys to service_role;
create function public.campex_issue_key(digest_hex text)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  delete from campex_wall.keys where expires<=now();
  insert into campex_wall.keys(digest,expires) values(decode(digest_hex,'hex'),now()+interval '10 minutes');
end $$;
revoke execute on function public.campex_issue_key(text) from public,anon,authenticated;
grant execute on function public.campex_issue_key(text) to service_role;
