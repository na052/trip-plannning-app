-- Create comments table for itinerary items
CREATE TABLE IF NOT EXISTS itinerary_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  itinerary_item_id UUID NOT NULL REFERENCES itinerary_items(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create reactions table for comments
CREATE TABLE IF NOT EXISTS comment_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id UUID NOT NULL REFERENCES itinerary_comments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reaction TEXT NOT NULL CHECK (reaction IN ('👍', '❤️', '😊', '🎉', '👀')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(comment_id, user_id, reaction)
);

-- Enable RLS
ALTER TABLE itinerary_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE comment_reactions ENABLE ROW LEVEL SECURITY;

-- Policies for comments: Users can view comments for itineraries they have access to
CREATE POLICY "Users can view comments for shared itineraries"
  ON itinerary_comments FOR SELECT
  USING (
    itinerary_item_id IN (
      SELECT id FROM itinerary_items
      WHERE itinerary_id IN (
        SELECT id FROM itineraries 
        WHERE user_id = auth.uid()
        OR id IN (
          SELECT itinerary_id FROM itinerary_shares WHERE user_id = auth.uid()
        )
      )
    )
  );

-- Users can insert comments if they have access to the itinerary
CREATE POLICY "Users can insert comments if they have access"
  ON itinerary_comments FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND itinerary_item_id IN (
      SELECT id FROM itinerary_items
      WHERE itinerary_id IN (
        SELECT id FROM itineraries WHERE user_id = auth.uid()
        UNION
        SELECT itinerary_id FROM itinerary_shares WHERE user_id = auth.uid()
      )
    )
  );

-- Users can update their own comments
CREATE POLICY "Users can update their own comments"
  ON itinerary_comments FOR UPDATE
  USING (user_id = auth.uid());

-- Users can delete their own comments
CREATE POLICY "Users can delete their own comments"
  ON itinerary_comments FOR DELETE
  USING (user_id = auth.uid());

-- Policies for reactions: Users can view reactions for comments they can see
CREATE POLICY "Users can view reactions"
  ON comment_reactions FOR SELECT
  USING (
    comment_id IN (
      SELECT id FROM itinerary_comments
      WHERE itinerary_item_id IN (
        SELECT id FROM itinerary_items
        WHERE itinerary_id IN (
          SELECT id FROM itineraries 
          WHERE user_id = auth.uid()
          OR id IN (
            SELECT itinerary_id FROM itinerary_shares WHERE user_id = auth.uid()
          )
        )
      )
    )
  );

-- Users can add reactions if they have access
CREATE POLICY "Users can add reactions if they have access"
  ON comment_reactions FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND comment_id IN (
      SELECT id FROM itinerary_comments
      WHERE itinerary_item_id IN (
        SELECT id FROM itinerary_items
        WHERE itinerary_id IN (
          SELECT id FROM itineraries WHERE user_id = auth.uid()
          UNION
          SELECT itinerary_id FROM itinerary_shares WHERE user_id = auth.uid()
        )
      )
    )
  );

-- Users can delete their own reactions
CREATE POLICY "Users can delete their own reactions"
  ON comment_reactions FOR DELETE
  USING (user_id = auth.uid());

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_comments_item ON itinerary_comments(itinerary_item_id);
CREATE INDEX IF NOT EXISTS idx_comments_user ON itinerary_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_reactions_comment ON comment_reactions(comment_id);
CREATE INDEX IF NOT EXISTS idx_reactions_user ON comment_reactions(user_id);

-- Update trigger for comments
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = now();
   RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON itinerary_comments
FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
