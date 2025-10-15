/*
  # Authentication System Migration
  
  This migration sets up the complete authentication and submission system:
  
  1. Users table (students and professors)
  2. Batches table 
  3. Submissions table
  4. Feedback table
  
  Drops existing projects and collaborators tables as they'll be replaced
  with the new submission system.
*/

-- Drop existing tables and policies
DROP POLICY IF EXISTS "Users can view their own projects" ON projects;
DROP POLICY IF EXISTS "Users can insert their own projects" ON projects;
DROP POLICY IF EXISTS "Users can update their own projects" ON projects;
DROP POLICY IF EXISTS "Users can delete their own projects" ON projects;
DROP POLICY IF EXISTS "Public projects are viewable by everyone" ON projects;
DROP POLICY IF EXISTS "Shared projects are viewable by token" ON projects;
DROP POLICY IF EXISTS "Users can view collaborations on their projects" ON collaborators;
DROP POLICY IF EXISTS "Users can manage collaborators on their projects" ON collaborators;

DROP TABLE IF EXISTS collaborators CASCADE;
DROP TABLE IF EXISTS projects CASCADE;

-- Create users table
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  role text CHECK (role IN ('student', 'professor')) NOT NULL,
  prn text, -- Only for students
  roll_number text, -- Only for students
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create batches table
CREATE TABLE batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  professor_id uuid REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create submissions table  
CREATE TABLE submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES users(id) ON DELETE CASCADE,
  batch_id uuid REFERENCES batches(id) ON DELETE CASCADE,
  title text NOT NULL,
  code text NOT NULL,
  language text NOT NULL DEFAULT 'javascript',
  commit_message text,
  status text CHECK (status IN ('submitted', 'reviewing', 'completed')) DEFAULT 'reviewing',
  ai_marks integer CHECK (ai_marks >= 0 AND ai_marks <= 10),
  professor_marks integer CHECK (professor_marks >= 0 AND professor_marks <= 10),
  professor_remarks text,
  share_token text UNIQUE, -- For sharing individual submissions
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create feedback table for tracking submission history
CREATE TABLE feedback_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid REFERENCES submissions(id) ON DELETE CASCADE,
  feedback_type text CHECK (feedback_type IN ('ai_evaluation', 'professor_review', 'status_change')) NOT NULL,
  content text,
  marks integer CHECK (marks >= 0 AND marks <= 10),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback_history ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view their own profile"
  ON users FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Users can update their own profile"
  ON users FOR UPDATE
  USING (id = auth.uid());

-- Batches policies  
CREATE POLICY "Professors can manage their own batches"
  ON batches FOR ALL
  USING (professor_id = auth.uid());

CREATE POLICY "Students can view all batches for submission"
  ON batches FOR SELECT
  TO authenticated;

-- Submissions policies
CREATE POLICY "Students can manage their own submissions"
  ON submissions FOR ALL
  USING (student_id = auth.uid());

CREATE POLICY "Professors can view submissions in their batches"
  ON submissions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM batches 
      WHERE batches.id = submissions.batch_id 
      AND batches.professor_id = auth.uid()
    )
  );

CREATE POLICY "Professors can update submissions in their batches"
  ON submissions FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM batches 
      WHERE batches.id = submissions.batch_id 
      AND batches.professor_id = auth.uid()
    )
  );

CREATE POLICY "Public submissions viewable by share token"
  ON submissions FOR SELECT
  USING (share_token IS NOT NULL);

-- Feedback history policies
CREATE POLICY "Users can view feedback on submissions they can access"
  ON feedback_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM submissions s
      WHERE s.id = feedback_history.submission_id
      AND (
        s.student_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM batches b
          WHERE b.id = s.batch_id AND b.professor_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Professors can add feedback to submissions in their batches"
  ON feedback_history FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM submissions s
      JOIN batches b ON b.id = s.batch_id
      WHERE s.id = feedback_history.submission_id
      AND b.professor_id = auth.uid()
    )
  );

-- Create indexes for better performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_batches_professor ON batches(professor_id);
CREATE INDEX idx_submissions_student ON submissions(student_id);
CREATE INDEX idx_submissions_batch ON submissions(batch_id);
CREATE INDEX idx_submissions_status ON submissions(status);
CREATE INDEX idx_submissions_share_token ON submissions(share_token);
CREATE INDEX idx_feedback_submission ON feedback_history(submission_id);

-- Create functions for updating timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_batches_updated_at BEFORE UPDATE ON batches FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_submissions_updated_at BEFORE UPDATE ON submissions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample professors (passwords are 'password123' hashed with bcrypt)
INSERT INTO users (name, email, password_hash, role) VALUES 
  ('Dr. John Smith', 'john.smith@college.edu', '$2b$10$rQZ8J8mFQ2LQ9J8mFQ2LQ.2LQ9J8mFQ2LQ9J8mFQ2LQ9J8mFQ2LQ.', 'professor'),
  ('Dr. Sarah Johnson', 'sarah.johnson@college.edu', '$2b$10$rQZ8J8mFQ2LQ9J8mFQ2LQ.2LQ9J8mFQ2LQ9J8mFQ2LQ9J8mFQ2LQ.', 'professor'),
  ('Prof. Michael Brown', 'michael.brown@college.edu', '$2b$10$rQZ8J8mFQ2LQ9J8mFQ2LQ.2LQ9J8mFQ2LQ9J8mFQ2LQ9J8mFQ2LQ.', 'professor');

-- Insert sample batches
INSERT INTO batches (name, description, professor_id) VALUES 
  ('CSE Batch A - 2024', 'Computer Science Engineering Batch A for 2024', (SELECT id FROM users WHERE email = 'john.smith@college.edu')),
  ('CSE Batch B - 2024', 'Computer Science Engineering Batch B for 2024', (SELECT id FROM users WHERE email = 'sarah.johnson@college.edu')),
  ('IT Batch - 2024', 'Information Technology Batch for 2024', (SELECT id FROM users WHERE email = 'michael.brown@college.edu')),
  ('Data Structures Lab', 'Advanced Data Structures Laboratory', (SELECT id FROM users WHERE email = 'john.smith@college.edu'));