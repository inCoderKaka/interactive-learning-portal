-- Designs read from your own PDF (req7 follow-up): the career-files bucket also keeps the design background (your PDF
-- with its text removed) and font files you upload so the design can use your exact fonts.
update storage.buckets
set allowed_mime_types = array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                               'font/ttf', 'font/otf', 'font/sfnt', 'application/font-sfnt', 'application/x-font-ttf', 'application/x-font-otf']
where id = 'career-files';
