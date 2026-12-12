-- A column-level REVOKE does not override a table-level GRANT in Postgres, so the earlier "revoke update (password_hash)"
-- did nothing. Owners now update and insert only the columns they own; the hash is written by set_share_password and
-- the view count by public_portfolio (both security definer).
revoke insert, update on public.share_links from authenticated;
grant insert (id, user_id, token, document_id, visibility, expires_at, disabled, label) on public.share_links to authenticated;
grant update (token, document_id, visibility, expires_at, disabled, label, updated_at) on public.share_links to authenticated;
