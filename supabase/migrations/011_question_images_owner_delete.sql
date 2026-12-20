-- Any signed-in account could delete any question image, and the bucket took files of any type and
-- size. Now only the uploader deletes an image, and the bucket takes images up to the editor's 10 MB.
drop policy "Authenticated users delete question images" on storage.objects;

create policy "Hosts delete their own question images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'question-images' and owner_id = (select auth.uid()::text));

update storage.buckets
set file_size_limit = 10 * 1024 * 1024, allowed_mime_types = array['image/*']
where id = 'question-images';
