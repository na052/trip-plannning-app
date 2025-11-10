-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own itineraries" ON itineraries;
DROP POLICY IF EXISTS "Users can insert their own itineraries" ON itineraries;
DROP POLICY IF EXISTS "Users can update their own itineraries" ON itineraries;
DROP POLICY IF EXISTS "Users can delete their own itineraries" ON itineraries;

DROP POLICY IF EXISTS "Users can view their own itinerary items" ON itinerary_items;
DROP POLICY IF EXISTS "Users can insert their own itinerary items" ON itinerary_items;
DROP POLICY IF EXISTS "Users can update their own itinerary items" ON itinerary_items;
DROP POLICY IF EXISTS "Users can delete their own itinerary items" ON itinerary_items;

-- New policies for itineraries with sharing support
CREATE POLICY "Users can view itineraries they own or have been shared with"
  ON itineraries FOR SELECT
  USING (
    user_id = auth.uid() 
    OR id IN (
      SELECT itinerary_id FROM itinerary_shares WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert their own itineraries"
  ON itineraries FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update itineraries they own or have editor role"
  ON itineraries FOR UPDATE
  USING (
    user_id = auth.uid()
    OR id IN (
      SELECT itinerary_id FROM itinerary_shares 
      WHERE user_id = auth.uid() AND role IN ('editor', 'owner')
    )
  );

CREATE POLICY "Users can delete their own itineraries"
  ON itineraries FOR DELETE
  USING (user_id = auth.uid());

-- New policies for itinerary_items with sharing support
CREATE POLICY "Users can view items from shared itineraries"
  ON itinerary_items FOR SELECT
  USING (
    itinerary_id IN (
      SELECT id FROM itineraries 
      WHERE user_id = auth.uid()
      OR id IN (
        SELECT itinerary_id FROM itinerary_shares WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can insert items if they have editor access"
  ON itinerary_items FOR INSERT
  WITH CHECK (
    itinerary_id IN (
      SELECT id FROM itineraries WHERE user_id = auth.uid()
      UNION
      SELECT itinerary_id FROM itinerary_shares 
      WHERE user_id = auth.uid() AND role IN ('editor', 'owner')
    )
  );

CREATE POLICY "Users can update items if they have editor access"
  ON itinerary_items FOR UPDATE
  USING (
    itinerary_id IN (
      SELECT id FROM itineraries WHERE user_id = auth.uid()
      UNION
      SELECT itinerary_id FROM itinerary_shares 
      WHERE user_id = auth.uid() AND role IN ('editor', 'owner')
    )
  );

CREATE POLICY "Users can delete items if they have editor access"
  ON itinerary_items FOR DELETE
  USING (
    itinerary_id IN (
      SELECT id FROM itineraries WHERE user_id = auth.uid()
      UNION
      SELECT itinerary_id FROM itinerary_shares 
      WHERE user_id = auth.uid() AND role IN ('editor', 'owner')
    )
  );
