-- Nexora ERP Seed Data
USE nexora_erp;

-- Roles
INSERT IGNORE INTO roles (id, name, description) VALUES
(1, 'Super Admin', 'Full access to every module and system settings'),
(2, 'HR Manager', 'Access to dashboard, employees, departments, attendance, leaves, payroll, and HR reports'),
(3, 'Sales Manager', 'Access to dashboard, customers, sales, invoices, view inventory, and sales reports'),
(4, 'Inventory Manager', 'Access to dashboard, inventory, suppliers, purchases, stock movements, and inventory reports');

-- Departments
INSERT IGNORE INTO departments (id, name, code, description) VALUES
(1, 'Engineering', 'ENG', 'Software development and technical operations'),
(2, 'Human Resources', 'HR', 'Talent acquisition, payroll, and employee relations'),
(3, 'Sales & Marketing', 'SLS', 'B2B/B2C sales, customer success, and marketing'),
(4, 'Operations & Inventory', 'OPS', 'Supply chain, warehousing, and procurement'),
(5, 'Finance & Accounts', 'FIN', 'Accounting, budgeting, and financial compliance');

-- Employees
INSERT IGNORE INTO employees (id, employee_code, first_name, last_name, email, phone, address, department_id, designation, joining_date, basic_salary, status) VALUES
(1, 'EMP-0001', 'Aarav', 'Sharma', 'aarav.sharma@nexoraerp.local', '+91-9876543210', 'Mumbai, India', 1, 'Senior Software Engineer', '2024-01-15', 85000.00, 'active'),
(2, 'EMP-0002', 'Priya', 'Patel', 'priya.patel@nexoraerp.local', '+91-9876543211', 'Bengaluru, India', 2, 'HR Manager', '2023-06-01', 72000.00, 'active'),
(3, 'EMP-0003', 'Rohan', 'Verma', 'rohan.verma@nexoraerp.local', '+91-9876543212', 'Delhi, India', 3, 'Sales Manager', '2023-09-10', 75000.00, 'active'),
(4, 'EMP-0004', 'Sneha', 'Iyer', 'sneha.iyer@nexoraerp.local', '+91-9876543213', 'Chennai, India', 4, 'Inventory Manager', '2024-02-20', 68000.00, 'active'),
(5, 'EMP-0005', 'Vikram', 'Nair', 'vikram.nair@nexoraerp.local', '+91-9876543214', 'Hyderabad, India', 5, 'Financial Analyst', '2024-05-05', 65000.00, 'active');

UPDATE departments SET head_employee_id = 1 WHERE id = 1;
UPDATE departments SET head_employee_id = 2 WHERE id = 2;
UPDATE departments SET head_employee_id = 3 WHERE id = 3;
UPDATE departments SET head_employee_id = 4 WHERE id = 4;
UPDATE departments SET head_employee_id = 5 WHERE id = 5;

-- Categories
INSERT IGNORE INTO categories (id, name, description) VALUES
(1, 'Electronics', 'Laptops, monitors, and peripherals'),
(2, 'Office Furniture', 'Ergonomic chairs, desks, and storage'),
(3, 'Networking', 'Routers, switches, and cables'),
(4, 'Stationery', 'Office supplies and consumables');

-- Products
INSERT IGNORE INTO products (id, sku, product_code, name, category_id, description, purchase_price, selling_price, current_stock, min_stock_level, unit) VALUES
(1, 'SKU-ELEC-001', 'PRD-001', 'ProBook 15 Laptop', 1, '15.6-inch business laptop, 16GB RAM, 512GB SSD', 48000.00, 62000.00, 24, 5, 'pcs'),
(2, 'SKU-ELEC-002', 'PRD-002', 'UltraView 27" 4K Monitor', 1, '27-inch IPS 4K UHD display', 18500.00, 25000.00, 15, 5, 'pcs'),
(3, 'SKU-FURN-001', 'PRD-003', 'ErgoMesh Executive Chair', 2, 'Breathable mesh office chair with lumbar support', 7500.00, 11500.00, 4, 6, 'pcs'),
(4, 'SKU-NET-001', 'PRD-004', 'Gigabit 24-Port Switch', 3, 'Managed enterprise network switch', 9200.00, 13500.00, 12, 4, 'pcs'),
(5, 'SKU-STAT-001', 'PRD-005', 'A4 Copier Paper (500 Sheets)', 4, '80 GSM premium A4 paper ream', 220.00, 340.00, 3, 20, 'ream');

-- Customers
INSERT IGNORE INTO customers (id, customer_code, name, email, phone, address, gst_number, outstanding_balance) VALUES
(1, 'CUST-001', 'Apex Tech Solutions Pvt Ltd', 'procurement@apextech.in', '+91-9811122233', 'Cyber Hub, Gurugram', '06AABCA1234D1Z5', 0.00),
(2, 'CUST-002', 'Horizon Digital Media', 'accounts@horizondigital.in', '+91-9822233344', 'Andheri West, Mumbai', '27AABCH5678E1Z2', 0.00),
(3, 'CUST-003', 'Vanguard Logistics', 'finance@vanguardlog.in', '+91-9833344455', 'Whitefield, Bengaluru', '29AABCV9012F1Z9', 0.00);

-- Suppliers
INSERT IGNORE INTO suppliers (id, supplier_code, name, contact_person, email, phone, address, gst_number, outstanding_balance) VALUES
(1, 'SUP-001', 'Global Hardware Distributors', 'Rajesh Mehta', 'sales@globalhw.in', '+91-9911122233', 'Nehru Place, New Delhi', '07AABCG1111A1Z1', 0.00),
(2, 'SUP-002', 'Comfort Workspace India', 'Anita Desai', 'orders@comfortws.in', '+91-9922233344', 'Pune, Maharashtra', '27AABCC2222B1Z2', 0.00);

-- Expenses
INSERT IGNORE INTO expenses (title, category, amount, expense_date, payment_method, reference_no, description) VALUES
('Office Rent - Current Month', 'Rent & Utilities', 45000.00, CURDATE(), 'bank_transfer', 'EXP-RENT-01', 'Monthly office lease payment'),
('Cloud Infrastructure & Hosting', 'IT & Software', 12500.00, CURDATE(), 'card', 'EXP-AWS-01', 'Production servers and database hosting'),
('Internet & Fiber Leased Line', 'Rent & Utilities', 4500.00, CURDATE(), 'bank_transfer', 'EXP-NET-01', 'High-speed business fiber');

-- Notifications
INSERT IGNORE INTO notifications (role_target, type, title, message, is_read) VALUES
('Inventory Manager', 'low_stock', 'Low Stock Alert: ErgoMesh Executive Chair', 'Current stock (4) is below minimum level (6).', 0),
('Inventory Manager', 'low_stock', 'Low Stock Alert: A4 Copier Paper', 'Current stock (3) is below minimum level (20).', 0),
('Super Admin', 'system', 'Welcome to Nexora ERP', 'System initialized and connected to MySQL database.', 0);
