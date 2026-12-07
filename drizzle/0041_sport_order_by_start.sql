CREATE FUNCTION renumber_sports(target_event_id uuid) RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  -- Move changed rows through negative numbers to avoid unique index collisions.
  WITH ordered AS (
    SELECT id, row_number() OVER (ORDER BY starts_at, display_order, id)::integer AS position
    FROM sports
    WHERE event_id = target_event_id
  )
  UPDATE sports AS sport
  SET display_order = -ordered.position
  FROM ordered
  WHERE sport.id = ordered.id AND sport.display_order <> ordered.position;

  UPDATE sports
  SET display_order = -display_order
  WHERE event_id = target_event_id AND display_order < 0;
END;
$$;
--> statement-breakpoint
SELECT renumber_sports(event_id) FROM (SELECT DISTINCT event_id FROM sports) AS sport_events;
