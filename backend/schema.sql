-- JAMB CBT Practice Platform Database Schema
-- MySQL Database

CREATE DATABASE IF NOT EXISTS jamb_cbt;
USE jamb_cbt;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    gender ENUM('Male', 'Female') NOT NULL,
    role ENUM('student', 'admin') DEFAULT 'student',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email)
);

-- Subjects table
CREATE TABLE IF NOT EXISTS subjects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    code VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Exams table
CREATE TABLE IF NOT EXISTS exams (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    subject_id INT NOT NULL,
    duration_minutes INT NOT NULL,
    total_questions INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
    INDEX idx_subject (subject_id)
);

-- Questions table
CREATE TABLE IF NOT EXISTS questions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    exam_id INT NOT NULL,
    question_number INT NOT NULL,
    content TEXT NOT NULL,
    option_a VARCHAR(255) NOT NULL,
    option_b VARCHAR(255) NOT NULL,
    option_c VARCHAR(255) NOT NULL,
    option_d VARCHAR(255) NOT NULL,
    correct_option ENUM('A', 'B', 'C', 'D') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
    INDEX idx_exam (exam_id)
);

-- User exam attempts table
CREATE TABLE IF NOT EXISTS user_exam_attempts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    exam_id INT NOT NULL,
    score INT DEFAULT 0,
    total_questions INT NOT NULL,
    status ENUM('in_progress', 'completed') DEFAULT 'in_progress',
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
    INDEX idx_user (user_id),
    INDEX idx_exam (exam_id),
    INDEX idx_status (status)
);

-- User answers table
CREATE TABLE IF NOT EXISTS user_answers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    attempt_id INT NOT NULL,
    question_id INT NOT NULL,
    selected_option ENUM('A', 'B', 'C', 'D') NOT NULL,
    is_correct BOOLEAN NOT NULL,
    answered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (attempt_id) REFERENCES user_exam_attempts(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
    INDEX idx_attempt (attempt_id)
);

-- Contact messages table
CREATE TABLE IF NOT EXISTS contact_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email)
);

-- Insert sample subjects
INSERT INTO subjects (name, code) VALUES
    ('Mathematics', 'MAT'),
    ('English Language', 'ENG'),
    ('Physics', 'PHY'),
    ('Chemistry', 'CHE'),
    ('Biology', 'BIO'),
    ('Economics', 'ECO'),
    ('Government', 'GOV'),
    ('Literature in English', 'LIT')
ON DUPLICATE KEY UPDATE name=name;

-- Insert sample exam for Mathematics
INSERT INTO exams (title, subject_id, duration_minutes, total_questions) 
SELECT 'Mathematics Mock Test 1', id, 60, 40 FROM subjects WHERE code = 'MAT' LIMIT 1;

-- Insert sample questions for the Mathematics exam
SET @exam_id = LAST_INSERT_ID();

INSERT INTO questions (exam_id, question_number, content, option_a, option_b, option_c, option_d, correct_option) VALUES
    (@exam_id, 1, 'What is the chemical symbol for Sodium?', 'So', 'Na', 'Sd', 'Sm', 'B'),
    (@exam_id, 2, 'Simplify: 2x + 3x - 5x', '0', '10x', '-10x', 'x', 'A'),
    (@exam_id, 3, 'If a triangle has angles 60°, 60°, and 60°, what type of triangle is it?', 'Right', 'Equilateral', 'Isosceles', 'Scalene', 'B'),
    (@exam_id, 4, 'What is the square root of 144?', '11', '12', '13', '14', 'B'),
    (@exam_id, 5, 'Solve for x: 2x + 5 = 15', '5', '10', '7.5', '4', 'A'),
    (@exam_id, 6, 'What is 25% of 200?', '25', '50', '75', '100', 'B'),
    (@exam_id, 7, 'A circle has a radius of 7cm. What is its diameter?', '7cm', '14cm', '21cm', '49cm', 'B'),
    (@exam_id, 8, 'What is the value of π (pi) approximately?', '3.14', '2.71', '1.41', '4.20', 'A'),
    (@exam_id, 9, 'If x = 3, what is 2x²?', '6', '12', '18', '36', 'C'),
    (@exam_id, 10, 'Convert 0.75 to a fraction', '3/5', '2/3', '3/4', '4/5', 'C');
