-- -- Add attendance table to existing gym CRM database
-- -- Run this script to add attendance tracking functionality

-- -- Attendance tracking table
-- CREATE TABLE IF NOT EXISTS public.attendance (
--     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
--     member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
--     gym_id UUID NOT NULL,
--     date DATE DEFAULT CURRENT_DATE,
--     created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
--     owner_id UUID NOT NULL
-- );

-- -- Add indexes for better performance
-- CREATE INDEX IF NOT EXISTS idx_attendance_member_id ON attendance(member_id);
-- CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
-- CREATE INDEX IF NOT EXISTS idx_attendance_gym_id ON attendance(gym_id);
-- CREATE INDEX IF NOT EXISTS idx_attendance_owner_id ON attendance(owner_id);

-- -- Add unique constraint to prevent duplicate attendance records for same member on same date
-- CREATE UNIQUE INDEX IF NOT EXISTS idx_attendance_member_date ON attendance(member_id, date);

-- -- Add comment
-- COMMENT ON TABLE attendance IS 'Daily attendance tracking with unique member-date constraint to prevent duplicate records';
-- COMMENT ON COLUMN attendance.date IS 'Date of attendance (defaults to current date)';
-- COMMENT ON COLUMN attendance.member_id IS 'Reference to member who attended';
-- COMMENT ON COLUMN attendance.gym_id IS 'Reference to gym location';
-- COMMENT ON COLUMN attendance.owner_id IS 'Reference to gym owner/admin who recorded attendance';



-- Enhanced attendance tracking table for mobile apps  
CREATE TABLE IF NOT EXISTS public.attendance (  
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),  
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,  
    gym_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,  
    check_in_datetime TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),  
    check_out_datetime TIMESTAMP WITH TIME ZONE,  
    total_check_ins INTEGER DEFAULT 1,  
    latitude DECIMAL(10, 8),  
    longitude DECIMAL(11, 8),  
    date DATE DEFAULT CURRENT_DATE,  
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),  
    owner_id UUID NOT NULL  
);  
  
-- Add indexes for better performance  
CREATE INDEX IF NOT EXISTS idx_attendance_member_id ON attendance(member_id);  
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);  
CREATE INDEX IF NOT EXISTS idx_attendance_gym_id ON attendance(gym_id);  
CREATE INDEX IF NOT EXISTS idx_attendance_owner_id ON attendance(owner_id);  
CREATE INDEX IF NOT EXISTS idx_attendance_check_in ON attendance(check_in_datetime);  
  
-- Add unique constraint to prevent duplicate check-ins on same datetime  
CREATE UNIQUE INDEX IF NOT EXISTS idx_attendance_member_datetime ON attendance(member_id, check_in_datetime);  
  
-- Enable RLS  
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;  
  
CREATE POLICY "Users can manage own gym attendance" ON attendance FOR ALL   
USING (owner_id = auth.uid());



-- Streaks tracking table  
CREATE TABLE IF NOT EXISTS public.streaks (  
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),  
    gym_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,  
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,  
    date DATE NOT NULL DEFAULT CURRENT_DATE,  
    present BOOLEAN DEFAULT TRUE,  
    total_check_ins INTEGER DEFAULT 0,  
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),  
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),  
    owner_id UUID NOT NULL  
);  
  
-- Add indexes  
CREATE INDEX IF NOT EXISTS idx_streaks_member_id ON streaks(member_id);  
CREATE INDEX IF NOT EXISTS idx_streaks_gym_id ON streaks(gym_id);  
CREATE INDEX IF NOT EXISTS idx_streaks_date ON streaks(date);  
CREATE INDEX IF NOT EXISTS idx_streaks_owner_id ON streaks(owner_id);  
  
-- Unique constraint: one streak record per member per day  
CREATE UNIQUE INDEX IF NOT EXISTS idx_streaks_member_date ON streaks(member_id, date);  
  
-- Enable RLS  
ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;  
  
CREATE POLICY "Users can manage own gym streaks" ON streaks FOR ALL   
USING (owner_id = auth.uid());  
  
-- Add comment  
COMMENT ON TABLE streaks IS 'Daily streak tracking derived from attendance records';  
COMMENT ON COLUMN streaks.present IS 'Whether member was present on this date';  
COMMENT ON COLUMN streaks.total_check_ins IS 'Total number of check-ins for this member on this date';