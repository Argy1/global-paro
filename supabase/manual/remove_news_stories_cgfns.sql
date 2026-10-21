-- Manual cleanup (NOT a migration, run it by hand in the Supabase SQL editor).
-- Removes News, Success Stories, and any CGFNS/TruMerit/VisaScreen content.
-- Deleted rows cannot be restored. Run the preview block first and check it.

-- 1. Preview: what will be deleted
SELECT 'content_items' AS source, type::text AS kind, title FROM public.content_items
  WHERE type IN ('News', 'SuccessStory')
     OR title ILIKE ANY (ARRAY['%cgfns%', '%trumerit%', '%truemerit%', '%visascreen%'])
UNION ALL
SELECT 'success_stories', 'SuccessStory', title FROM public.success_stories
UNION ALL
SELECT 'quickstart_chapters', 'QuickstartChapter', title FROM public.quickstart_chapters
  WHERE slug ILIKE '%cgfns%' OR title ILIKE ANY (ARRAY['%cgfns%', '%trumerit%', '%truemerit%', '%visascreen%']);

-- 2. Delete
BEGIN;
DELETE FROM public.content_items
  WHERE type IN ('News', 'SuccessStory')
     OR title ILIKE ANY (ARRAY['%cgfns%', '%trumerit%', '%truemerit%', '%visascreen%']);
DELETE FROM public.success_stories;
DELETE FROM public.quickstart_chapters
  WHERE slug ILIKE '%cgfns%'
     OR title ILIKE ANY (ARRAY['%cgfns%', '%trumerit%', '%truemerit%', '%visascreen%']);
COMMIT;

-- 3. Check: all three counts must be 0
SELECT
  (SELECT count(*) FROM public.content_items WHERE type IN ('News', 'SuccessStory')) AS news_and_stories,
  (SELECT count(*) FROM public.success_stories) AS success_stories,
  (SELECT count(*) FROM public.quickstart_chapters WHERE slug ILIKE '%cgfns%') AS cgfns_chapters;
