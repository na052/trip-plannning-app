-- Create itinerary_shares table for sharing functionality
CREATE TABLE IF NOT EXISTS itinerary_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  itinerary_id UUID NOT NULL REFERENCES itineraries(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('viewer', 'editor', 'owner')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(itinerary_id, user_id)
);

-- Enable RLS
ALTER TABLE itinerary_shares ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view shares for itineraries they own or have been shared with
CREATE POLICY "Users can view shares for their itineraries"
  ON itinerary_shares FOR SELECT
  USING (
    auth.uid() IN (
      SELECT user_id FROM itineraries WHERE id = itinerary_id
      UNION
      SELECT user_id FROM itinerary_shares WHERE itinerary_id = itinerary_shares.itinerary_id
    )
  );

-- Policy: Only owners can insert/update/delete shares
CREATE POLICY "Only owners can manage shares"
  ON itinerary_shares FOR ALL
  USING (
    auth.uid() IN (
      SELECT user_id FROM itineraries WHERE id = itinerary_id
    )
  );

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_itinerary_shares_itinerary ON itinerary_shares(itinerary_id);
CREATE INDEX IF NOT EXISTS idx_itinerary_shares_user ON itinerary_shares(user_id);

-- Create a view to get user profiles for sharing
CREATE OR REPLACE VIEW user_profiles AS
SELECT 
  id,
  email,
  raw_user_meta_data->>'full_name' as full_name
FROM auth.users;
