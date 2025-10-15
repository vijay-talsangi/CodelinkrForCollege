-- Insert a sample professor user (password: "professor123")
INSERT INTO users (id, name, email, password_hash, role) VALUES 
('550e8400-e29b-41d4-a716-446655440001', 'Dr. Sarah Johnson', 'professor@college.edu', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewaBnBdmvM5lG1a.', 'professor');

-- Insert some sample batches
INSERT INTO batches (id, name, description, professor_id) VALUES 
('650e8400-e29b-41d4-a716-446655440001', 'Computer Science - Batch A', 'First year computer science students', '550e8400-e29b-41d4-a716-446655440001'),
('650e8400-e29b-41d4-a716-446655440002', 'Data Structures Lab', 'Advanced data structures and algorithms', '550e8400-e29b-41d4-a716-446655440001'),
('650e8400-e29b-41d4-a716-446655440003', 'Web Development Batch', 'Full stack web development course', '550e8400-e29b-41d4-a716-446655440001');

-- Insert sample students (password: "student123")
INSERT INTO users (id, name, email, password_hash, role, prn, roll_number) VALUES 
('450e8400-e29b-41d4-a716-446655440001', 'John Smith', 'john.smith@student.edu', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewaBnBdmvM5lG1a.', 'student', 'PRN001', 'CS2024001'),
('450e8400-e29b-41d4-a716-446655440002', 'Emily Davis', 'emily.davis@student.edu', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewaBnBdmvM5lG1a.', 'student', 'PRN002', 'CS2024002'),
('450e8400-e29b-41d4-a716-446655440003', 'Michael Brown', 'mike.brown@student.edu', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewaBnBdmvM5lG1a.', 'student', 'PRN003', 'CS2024003');

-- Insert sample submissions
INSERT INTO submissions (id, title, code, language, user_id, batch_id, status, ai_marks) VALUES 
('750e8400-e29b-41d4-a716-446655440001', 'Binary Search Implementation', 'def binary_search(arr, target):\n    left, right = 0, len(arr) - 1\n    while left <= right:\n        mid = (left + right) // 2\n        if arr[mid] == target:\n            return mid\n        elif arr[mid] < target:\n            left = mid + 1\n        else:\n            right = mid - 1\n    return -1', 'python', '450e8400-e29b-41d4-a716-446655440001', '650e8400-e29b-41d4-a716-446655440002', 'submitted', 8),
('750e8400-e29b-41d4-a716-446655440002', 'Bubble Sort Algorithm', 'function bubbleSort(arr) {\n    for (let i = 0; i < arr.length; i++) {\n        for (let j = 0; j < arr.length - i - 1; j++) {\n            if (arr[j] > arr[j + 1]) {\n                [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];\n            }\n        }\n    }\n    return arr;\n}', 'javascript', '450e8400-e29b-41d4-a716-446655440002', '650e8400-e29b-41d4-a716-446655440002', 'reviewing', 7),
('750e8400-e29b-41d4-a716-446655440003', 'Hello World Program', 'public class HelloWorld {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}', 'java', '450e8400-e29b-41d4-a716-446655440003', '650e8400-e29b-41d4-a716-446655440001', 'completed', 9);

-- Insert sample feedback
INSERT INTO feedback_history (submission_id, feedback_type, content, marks) VALUES 
('750e8400-e29b-41d4-a716-446655440001', 'ai_evaluation', 'Good implementation of binary search with proper time complexity. Code is clean and well-structured.', 8),
('750e8400-e29b-41d4-a716-446655440002', 'ai_evaluation', 'Correct bubble sort implementation. Consider adding comments for better readability.', 7),
('750e8400-e29b-41d4-a716-446655440003', 'ai_evaluation', 'Perfect Hello World program. Follows Java conventions properly.', 9),
('750e8400-e29b-41d4-a716-446655440003', 'professor_review', 'Excellent work! This is a perfect starting program for Java.', 10);