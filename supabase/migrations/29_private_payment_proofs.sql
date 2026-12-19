-- Payment receipts are private: the bucket stops serving public URLs and only
-- admins (and the uploader) can read an object, through a signed URL.

update storage.buckets
   set public = false
 where id = 'payment_proofs';

drop policy if exists "Anyone can view payment proofs" on storage.objects;
drop policy if exists "Admins can read payment proofs" on storage.objects;
create policy "Admins can read payment proofs"
  on storage.objects for select to authenticated
  using (bucket_id = 'payment_proofs' and public.is_admin(auth.uid()));

drop policy if exists "Users can read their own payment proofs" on storage.objects;
create policy "Users can read their own payment proofs"
  on storage.objects for select to authenticated
  using (bucket_id = 'payment_proofs' and (storage.foldername(name))[1] = auth.uid()::text);
