/*
  # TriPal Database Schema

  1. New Tables
    - `profiles` - User profile information
      - `id` (uuid, references auth.users)
      - `email` (text)
      - `full_name` (text)
      - `avatar_url` (text, optional)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `trips` - Trip itineraries and plans
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `title` (text)
      - `destination` (text)
      - `start_date` (date)
      - `end_date` (date)
      - `budget` (numeric)
      - `status` (text: planning, booked, completed)
      - `preferences` (jsonb)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `trip_collaborators` - Shared trip planning
      - `id` (uuid, primary key)
      - `trip_id` (uuid, references trips)
      - `user_id` (uuid, references profiles)
      - `role` (text: owner, editor, viewer)
      - `created_at` (timestamp)
    
    - `recommendations` - AI-generated travel recommendations
      - `id` (uuid, primary key)
      - `trip_id` (uuid, references trips)
      - `type` (text: hotel, flight, activity)
      - `title` (text)
      - `description` (text)
      - `price` (numeric)
      - `rating` (numeric)
      - `image_url` (text)
      - `booking_url` (text)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
    - Add policies for trip collaboration features
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create trips table
CREATE TABLE IF NOT EXISTS trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  destination text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  budget numeric DEFAULT 0,
  status text DEFAULT 'planning' CHECK (status IN ('planning', 'booked', 'completed')),
  preferences jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create trip collaborators table
CREATE TABLE IF NOT EXISTS trip_collaborators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid REFERENCES trips(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  role text DEFAULT 'viewer' CHECK (role IN ('owner', 'editor', 'viewer')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(trip_id, user_id)
);

-- Create recommendations table
CREATE TABLE IF NOT EXISTS recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid REFERENCES trips(id) ON DELETE CASCADE NOT NULL,
  type text NOT NULL CHECK (type IN ('hotel', 'flight', 'activity')),
  title text NOT NULL,
  description text,
  price numeric DEFAULT 0,
  rating numeric DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
  image_url text,
  booking_url text,
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE trip_collaborators ENABLE ROW LEVEL SECURITY;
ALTER TABLE recommendations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- RLS Policies for trips
CREATE POLICY "Users can view own trips"
  ON trips FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM trip_collaborators 
    WHERE trip_id = trips.id AND user_id = auth.uid()
  ));

CREATE POLICY "Users can create own trips"
  ON trips FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own trips"
  ON trips FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM trip_collaborators 
    WHERE trip_id = trips.id AND user_id = auth.uid() AND role IN ('owner', 'editor')
  ));

CREATE POLICY "Users can delete own trips"
  ON trips FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- RLS Policies for trip_collaborators
CREATE POLICY "Users can view trip collaborators"
  ON trip_collaborators FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM trips WHERE id = trip_id AND user_id = auth.uid()
  ));

CREATE POLICY "Trip owners can manage collaborators"
  ON trip_collaborators FOR ALL
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM trips WHERE id = trip_id AND user_id = auth.uid()
  ));

-- RLS Policies for recommendations
CREATE POLICY "Users can view trip recommendations"
  ON recommendations FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM trips 
    WHERE id = trip_id AND (
      user_id = auth.uid() OR 
      EXISTS (SELECT 1 FROM trip_collaborators WHERE trip_id = trips.id AND user_id = auth.uid())
    )
  ));

CREATE POLICY "Users can manage trip recommendations"
  ON recommendations FOR ALL
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM trips 
    WHERE id = trip_id AND (
      user_id = auth.uid() OR 
      EXISTS (SELECT 1 FROM trip_collaborators WHERE trip_id = trips.id AND user_id = auth.uid() AND role IN ('owner', 'editor'))
    )
  ));

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_trips_updated_at BEFORE UPDATE ON trips
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();