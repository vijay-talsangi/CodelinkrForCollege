/*
  # Complete Authentication and Submission System
  
  Run this SQL script directly in your Supabase SQL Editor to set up the complete system.
  This replaces the old projects/collaborators system with a proper student/professor submission system.
*/

-- First, clean up any existing data and policies (only if tables exist)
DO $$ 
BEGIN
    -- Drop policies only if the tables exist
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'projects') THEN
        DROP POLICY IF EXISTS "Users can view their own projects" ON projects;
        DROP POLICY IF EXISTS "Users can insert their own projects" ON projects;
        DROP POLICY IF EXISTS "Users can update their own projects" ON projects;
        DROP POLICY IF EXISTS "Users can delete their own projects" ON projects;
        DROP POLICY IF EXISTS "Public projects are viewable by everyone" ON projects;
        DROP POLICY IF EXISTS "Shared projects are viewable by token" ON projects;
    END IF;
    
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'collaborators') THEN
        DROP POLICY IF EXISTS "Users can view collaborations on their projects" ON collaborators;
        DROP POLICY IF EXISTS "Users can manage collaborators on their projects" ON collaborators;
    END IF;
END $$;

-- Drop tables if they exist
DROP TABLE IF EXISTS collaborators CASCADE;
DROP TABLE IF EXISTS projects CASCADE;

-- Create users table for our custom auth system
DROP TABLE IF EXISTS users CASCADE;
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  role text CHECK (role IN ('student', 'professor')) NOT NULL,
  prn text, -- Student ID number
  roll_number text, -- Roll number for students
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create batches table (classes/groups managed by professors)
DROP TABLE IF EXISTS batches CASCADE;
CREATE TABLE batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  professor_id uuid REFERENCES users(id) ON DELETE CASCADE,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create submissions table (student code submissions)
DROP TABLE IF EXISTS submissions CASCADE;
CREATE TABLE submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES users(id) ON DELETE CASCADE,
  batch_id uuid REFERENCES batches(id) ON DELETE CASCADE,
  title text NOT NULL,
  code text NOT NULL,
  language text NOT NULL DEFAULT 'javascript',
  commit_message text,
  status text CHECK (status IN ('submitted', 'reviewing', 'completed')) DEFAULT 'submitted',
  ai_marks integer CHECK (ai_marks >= 0 AND ai_marks <= 10),
  professor_marks integer CHECK (professor_marks >= 0 AND professor_marks <= 10),
  professor_remarks text,
  share_token text UNIQUE,
  submitted_at timestamptz DEFAULT now(),
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create feedback history table for tracking all feedback and changes
DROP TABLE IF EXISTS feedback_history CASCADE;
CREATE TABLE feedback_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid REFERENCES submissions(id) ON DELETE CASCADE,
  feedback_type text CHECK (feedback_type IN ('ai_evaluation', 'professor_review', 'status_change')) NOT NULL,
  content text,
  marks integer CHECK (marks >= 0 AND marks <= 10),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- Since we're using custom JWT auth, we'll disable RLS and rely on application-level security
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE batches DISABLE ROW LEVEL SECURITY;
ALTER TABLE submissions DISABLE ROW LEVEL SECURITY;
ALTER TABLE feedback_history DISABLE ROW LEVEL SECURITY;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_batches_professor ON batches(professor_id);
CREATE INDEX IF NOT EXISTS idx_batches_active ON batches(is_active);
CREATE INDEX IF NOT EXISTS idx_submissions_student ON submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_submissions_batch ON submissions(batch_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status);
CREATE INDEX IF NOT EXISTS idx_submissions_share_token ON submissions(share_token);
CREATE INDEX IF NOT EXISTS idx_feedback_submission ON feedback_history(submission_id);

-- Create function for updating timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
DROP TRIGGER IF EXISTS update_batches_updated_at ON batches;
DROP TRIGGER IF EXISTS update_submissions_updated_at ON submissions;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_batches_updated_at BEFORE UPDATE ON batches FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_submissions_updated_at BEFORE UPDATE ON submissions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample professors (password is 'password123')
-- Hash generated with: bcrypt.hashSync('password123', 10)
INSERT INTO users (name, email, password_hash, role) VALUES 
  ('Dr. John Smith', 'john.smith@college.edu', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'professor'),
  ('Dr. Sarah Johnson', 'sarah.johnson@college.edu', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'professor'),
  ('Prof. Michael Brown', 'michael.brown@college.edu', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'professor')
ON CONFLICT (email) DO NOTHING;

-- Insert sample batches
INSERT INTO batches (name, description, professor_id, is_active) VALUES 
  ('CSE Batch A - 2024', 'Computer Science Engineering Batch A for 2024', (SELECT id FROM users WHERE email = 'john.smith@college.edu' LIMIT 1), true),
  ('CSE Batch B - 2024', 'Computer Science Engineering Batch B for 2024', (SELECT id FROM users WHERE email = 'sarah.johnson@college.edu' LIMIT 1), true),
  ('IT Batch - 2024', 'Information Technology Batch for 2024', (SELECT id FROM users WHERE email = 'michael.brown@college.edu' LIMIT 1), true),
  ('Data Structures Lab', 'Advanced Data Structures Laboratory', (SELECT id FROM users WHERE email = 'john.smith@college.edu' LIMIT 1), true)
ON CONFLICT DO NOTHING;

-- Insert a sample student for testing
INSERT INTO users (name, email, password_hash, role, prn, roll_number) VALUES 
  ('John Doe', 'student@college.edu', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'student', 'PRN001', 'CS001')
ON CONFLICT (email) DO NOTHING;

-- Create sample submission for testing
INSERT INTO submissions (student_id, batch_id, title, code, language, status, share_token) VALUES 
  (
    (SELECT id FROM users WHERE email = 'student@college.edu' LIMIT 1),
    (SELECT id FROM batches WHERE name = 'CSE Batch A - 2024' LIMIT 1),
    'Hello World Program',
    'console.log("Hello, World!");',
    'javascript',
    'submitted',
    'demo_share_token_123'
  )
ON CONFLICT DO NOTHING;