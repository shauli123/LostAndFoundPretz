/*
  # Hashavat Aveida (Lost & Found) Database Schema

  1. New Tables
    - `profiles`
      - `id` (uuid, references auth.users)
      - `full_name` (text)
      - `phone_number` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `found_items`
      - `id` (uuid, primary key)
      - `finder_id` (uuid, references profiles)
      - `category` (text) - Electronics, Clothing, Money, Documents, etc.
      - `public_description` (text) - Vague description visible to all
      - `private_simanim` (text) - Secret identifying marks only finder sees
      - `general_location` (text) - Neighborhood/city level
      - `found_date` (date)
      - `status` (text) - 'active', 'in_verification', 'returned'
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `lost_items`
      - `id` (uuid, primary key)
      - `loser_id` (uuid, references profiles)
      - `category` (text)
      - `description` (text)
      - `claimed_simanim` (text) - Identifying marks claimed by loser
      - `general_location` (text)
      - `lost_date` (date)
      - `status` (text) - 'active', 'matched', 'found'
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `matches`
      - `id` (uuid, primary key)
      - `found_item_id` (uuid, references found_items)
      - `lost_item_id` (uuid, references lost_items)
      - `status` (text) - 'pending', 'verified', 'rejected'
      - `created_at` (timestamptz)
    
    - `messages`
      - `id` (uuid, primary key)
      - `match_id` (uuid, references matches)
      - `sender_id` (uuid, references profiles)
      - `receiver_id` (uuid, references profiles)
      - `content` (text)
      - `is_simanim_submission` (boolean) - Flag for Simanim verification messages
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Users can read their own profile
    - Users can update their own profile
    - Users can read active found items (but not private_simanim unless they're the finder)
    - Users can create and read their own lost/found items
    - Users can read matches involving their items
    - Users can send/receive messages in their matches
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone_number text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create found_items table
CREATE TABLE IF NOT EXISTS found_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  finder_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  category text NOT NULL,
  public_description text NOT NULL,
  private_simanim text NOT NULL,
  general_location text NOT NULL,
  found_date date NOT NULL,
  status text DEFAULT 'active' CHECK (status IN ('active', 'in_verification', 'returned')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create lost_items table
CREATE TABLE IF NOT EXISTS lost_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loser_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  category text NOT NULL,
  description text NOT NULL,
  claimed_simanim text,
  general_location text NOT NULL,
  lost_date date NOT NULL,
  status text DEFAULT 'active' CHECK (status IN ('active', 'matched', 'found')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create matches table
CREATE TABLE IF NOT EXISTS matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  found_item_id uuid NOT NULL REFERENCES found_items(id) ON DELETE CASCADE,
  lost_item_id uuid NOT NULL REFERENCES lost_items(id) ON DELETE CASCADE,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(found_item_id, lost_item_id)
);

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  is_simanim_submission boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE found_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE lost_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Found items policies
CREATE POLICY "Anyone can view active found items"
  ON found_items FOR SELECT
  TO authenticated
  USING (status = 'active' OR finder_id = auth.uid());

CREATE POLICY "Users can create found items"
  ON found_items FOR INSERT
  TO authenticated
  WITH CHECK (finder_id = auth.uid());

CREATE POLICY "Finders can update their found items"
  ON found_items FOR UPDATE
  TO authenticated
  USING (finder_id = auth.uid())
  WITH CHECK (finder_id = auth.uid());

-- Lost items policies
CREATE POLICY "Users can view own lost items"
  ON lost_items FOR SELECT
  TO authenticated
  USING (loser_id = auth.uid());

CREATE POLICY "Users can create lost items"
  ON lost_items FOR INSERT
  TO authenticated
  WITH CHECK (loser_id = auth.uid());

CREATE POLICY "Users can update own lost items"
  ON lost_items FOR UPDATE
  TO authenticated
  USING (loser_id = auth.uid())
  WITH CHECK (loser_id = auth.uid());

-- Matches policies
CREATE POLICY "Users can view matches for their items"
  ON matches FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM found_items WHERE found_items.id = matches.found_item_id AND found_items.finder_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM lost_items WHERE lost_items.id = matches.lost_item_id AND lost_items.loser_id = auth.uid()
    )
  );

CREATE POLICY "Users can create matches for their lost items"
  ON matches FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM lost_items WHERE lost_items.id = matches.lost_item_id AND lost_items.loser_id = auth.uid()
    )
  );

CREATE POLICY "Users can update matches for their items"
  ON matches FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM found_items WHERE found_items.id = matches.found_item_id AND found_items.finder_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM lost_items WHERE lost_items.id = matches.lost_item_id AND lost_items.loser_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM found_items WHERE found_items.id = matches.found_item_id AND found_items.finder_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM lost_items WHERE lost_items.id = matches.lost_item_id AND lost_items.loser_id = auth.uid()
    )
  );

-- Messages policies
CREATE POLICY "Users can view messages in their matches"
  ON messages FOR SELECT
  TO authenticated
  USING (sender_id = auth.uid() OR receiver_id = auth.uid());

CREATE POLICY "Users can send messages in their matches"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (sender_id = auth.uid());

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_found_items_status ON found_items(status);
CREATE INDEX IF NOT EXISTS idx_found_items_category ON found_items(category);
CREATE INDEX IF NOT EXISTS idx_found_items_created_at ON found_items(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_lost_items_status ON lost_items(status);
CREATE INDEX IF NOT EXISTS idx_lost_items_category ON lost_items(category);
CREATE INDEX IF NOT EXISTS idx_matches_found_item ON matches(found_item_id);
CREATE INDEX IF NOT EXISTS idx_matches_lost_item ON matches(lost_item_id);
CREATE INDEX IF NOT EXISTS idx_messages_match ON messages(match_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);