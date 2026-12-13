-- Uploaded resumes (req7): a resume can be a file you upload (PDF or Word) instead of one built in the editor.
-- The file lives in this private bucket under <user_id>/<file id>; the document row (documents.data.upload) keeps its
-- name, type, size and text. Files are never overwritten: each upload gets a new id, so versions keep their file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('career-files', 'career-files', false, 10485760,
        array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;

create policy "own career files read" on storage.objects for select to authenticated
  using (bucket_id = 'career-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own career files insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'career-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own career files update" on storage.objects for update to authenticated
  using (bucket_id = 'career-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own career files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'career-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
