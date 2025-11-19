-- Create time_off_requests table for vacation and sick leave
CREATE TABLE IF NOT EXISTS time_off_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL CHECK (type IN ('VACATION', 'SICK', 'PERSONAL')),
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT,
  admin_notes TEXT,
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT valid_date_range CHECK (end_date >= start_date)
);

-- Create indexes for better performance
CREATE INDEX idx_time_off_employee_id ON time_off_requests(employee_id);
CREATE INDEX idx_time_off_status ON time_off_requests(status);
CREATE INDEX idx_time_off_dates ON time_off_requests(start_date, end_date);

-- Enable RLS
ALTER TABLE time_off_requests ENABLE ROW LEVEL SECURITY;

-- Policy: Employees can view their own requests
CREATE POLICY "Employees can view own time off requests"
ON time_off_requests
FOR SELECT
USING (
  auth.uid() = employee_id
);

-- Policy: Employees can insert their own requests
CREATE POLICY "Employees can create time off requests"
ON time_off_requests
FOR INSERT
WITH CHECK (
  auth.uid() = employee_id
);

-- Policy: Employees can update their own PENDING requests
CREATE POLICY "Employees can update own pending requests"
ON time_off_requests
FOR UPDATE
USING (
  auth.uid() = employee_id AND status = 'PENDING'
);

-- Policy: Employees can delete their own PENDING requests
CREATE POLICY "Employees can delete own pending requests"
ON time_off_requests
FOR DELETE
USING (
  auth.uid() = employee_id AND status = 'PENDING'
);

-- Policy: Admins can view all requests
CREATE POLICY "Admins can view all time off requests"
ON time_off_requests
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'ADMIN'
  )
);

-- Policy: Admins can update any request
CREATE POLICY "Admins can update time off requests"
ON time_off_requests
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'ADMIN'
  )
);

-- Policy: Admins can delete any request
CREATE POLICY "Admins can delete time off requests"
ON time_off_requests
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'ADMIN'
  )
);

-- Add updated_at trigger
CREATE TRIGGER update_time_off_requests_updated_at
BEFORE UPDATE ON time_off_requests
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

-- Add comment
COMMENT ON TABLE time_off_requests IS 'Stores employee time-off requests including vacation, sick leave, and personal days';
