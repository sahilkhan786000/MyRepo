-- Add attendance table to existing gym CRM database
-- Run this script to add attendance tracking functionality

-- Attendance tracking table
CREATE TABLE IF NOT EXISTS public.attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    gym_id UUID NOT NULL,
    date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    owner_id UUID NOT NULL
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_attendance_member_id ON attendance(member_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
CREATE INDEX IF NOT EXISTS idx_attendance_gym_id ON attendance(gym_id);
CREATE INDEX IF NOT EXISTS idx_attendance_owner_id ON attendance(owner_id);

-- Add unique constraint to prevent duplicate attendance records for same member on same date
CREATE UNIQUE INDEX IF NOT EXISTS idx_attendance_member_date ON attendance(member_id, date);

-- Add comment
COMMENT ON TABLE attendance IS 'Daily attendance tracking with unique member-date constraint to prevent duplicate records';
COMMENT ON COLUMN attendance.date IS 'Date of attendance (defaults to current date)';
COMMENT ON COLUMN attendance.member_id IS 'Reference to member who attended';
COMMENT ON COLUMN attendance.gym_id IS 'Reference to gym location';
COMMENT ON COLUMN attendance.owner_id IS 'Reference to gym owner/admin who recorded attendance';
