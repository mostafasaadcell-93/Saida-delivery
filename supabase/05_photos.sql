-- Real dish & cover photos uploaded by the owner from the app (public bucket, only the owner can add/replace/remove)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "photos: owner uploads" on storage.objects;
drop policy if exists "photos: owner updates" on storage.objects;
drop policy if exists "photos: owner deletes" on storage.objects;
create policy "photos: owner uploads" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and public.is_owner());
create policy "photos: owner updates" on storage.objects for update to authenticated using (bucket_id = 'photos' and public.is_owner());
create policy "photos: owner deletes" on storage.objects for delete to authenticated using (bucket_id = 'photos' and public.is_owner());
