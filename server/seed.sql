USE nexora_erp;

-- Roles
INSERT IGNORE INTO roles (id, name, description) VALUES
(1, 'Super Admin', 'Full access to every module and system settings'),
(2, 'HR Manager', 'Access to employees, departments, attendance, leaves, payroll, and HR reports'),
(3, 'Sales Manager', 'Access to customers, sales, invoices, view inventory, and sales reports'),
(4, 'Inventory Manager', 'Access to inventory, suppliers, purchases, stock movements, and inventory reports');

-- Departments
INSERT IGNORE INTO departments (id, name, code, description) VALUES
(1, 'Engineering & IT', 'ENG', 'Software development, infrastructure, and IT support'),
(2, 'Sales & Marketing', 'SLS', 'B2B sales, account management, and marketing'),
(3, 'Human Resources', 'HR', 'Talent acquisition, payroll, and employee relations'),
(4, 'Operations & Logistics', 'OPS', 'Supply chain, warehousing, and fulfillment'),
(5, 'Finance & Accounts', 'FIN', 'Accounting, budgeting, and financial reporting');

-- Employees
INSERT IGNORE INTO employees (id, employee_code, first_name, last_name, email, phone, address, department_id, designation, joining_date, basic_salary, status) VALUES
(1, 'EMP-0001', 'Aarav', 'Sharma', 'aarav.sharma@nexoraerp.local', '+91 98765 43210', 'Indiranagar, Bengaluru', 1, 'Senior Software Engineer', '2024-01-15', 85000.00, 'active'),
(2, 'EMP-0002', 'Priya', 'Nair', 'priya.nair@nexoraerp.local', '+91 98765 43211', 'Koramangala, Bengaluru', 3, 'HR Manager', '2023-06-01', 72000.00, 'active'),
(3, 'EMP-0003', 'Rohan', 'Verma', 'rohan.verma@nexoraerp.local', '+91 98765 43212', 'HSR Layout, Bengaluru', 2, 'Sales Manager', '2023-09-10', 78000.00, 'active'),
(4, 'EMP-0004', 'Sneha', 'Patel', 'sneha.patel@nexoraerp.local', '+91 98765 43213', 'Whitefield, Bengaluru', 4, 'Inventory Manager', '2024-03-01', 65000.00, 'active'),
(5, 'EMP-0005', 'Vikram', 'Mehta', 'vikram.mehta@nexoraerp.local', '+91 98765 43214', 'Jayanagar, Bengaluru', 5, 'Senior Accountant', '2024-02-20', 60000.00, 'active');

-- Categories
INSERT IGNORE INTO categories (id, name, description) VALUES
(1, 'Electronics', 'Laptops, monitors, and office hardware'),
(2, 'Office Furniture', 'Ergonomic chairs, desks, and cabinets'),
(3, 'Networking', 'Routers, switches, and cables'),
(4, 'Accessories', 'Keyboards, mice, docks, and webcams');

-- Products
INSERT IGNORE INTO products (id, sku, product_code, name, description, category_id, purchase_price, selling_price, current_stock, min_stock_level, unit) VALUES
(1, 'SKU-ELEC-001', 'PRD-1001', 'ProBook 15 Laptop', '15.6-inch Business Laptop, 16GB RAM, 512GB SSD', 1, 52000.00, 68000.00, 25, 8, 'pcs'),
(2, 'SKU-ELEC-002', 'PRD-1002', 'UltraView 27" 4K Monitor', '27-inch IPS 4K UHD Monitor with USB-C', 1, 22000.00, 31500.00, 18, 5, 'pcs'),
(3, 'SKU-FURN-001', 'PRD-1003', 'ErgoMesh Pro Chair', 'Ergonomic mesh office chair with lumbar support', 2, 8500.00, 14500.00, 6, 10, 'pcs'),
(4, 'SKU-NET-001', 'PRD-1004', 'Gigabit 24-Port Switch', 'Managed 24-Port Gigabit Ethernet Switch', 3, 11000.00, 16800.00, 12, 4, 'pcs'),
(5, 'SKU-ACC-001', 'PRD-1005', 'Mechanical Wireless Keyboard', 'Low-profile wireless mechanical keyboard', 4, 3200.00, 5400.00, 4, 10, 'pcs'),
(6, 'SKU-ACC-002', 'PRD-1006', 'USB-C 10-in-1 Hub', 'Multiport USB-C docking station with HDMI & PD', 4, 1800.00, 3200.00, 40, 12, 'pcs');

-- Customers
INSERT IGNORE INTO customers (id, customer_code, name, email, phone, address, gst_number, outstanding_balance) VALUES
(1, 'CUST-0001', 'Apex Tech Solutions', 'procurement@apextech.in', '+91 80 2233 4455', 'MG Road, Bengaluru', '29AABCA1234D1Z2', 0.00),
(2, 'CUST-0002', 'Horizon Systems Pvt Ltd', 'accounts@horizonsys.com', '+91 22 6677 8899', 'Andheri East, Mumbai', '27AABCH5678E1Z9', 15000.00),
(3, 'CUST-0003', 'Vertex Innovations', 'orders@vertexinnov.in', '+91 44 3344 5566', 'T. Nagar, Chennai', '33AABCV9012F1Z4', 0.00);

-- Suppliers
INSERT IGNORE INTO suppliers (id, supplier_code, name, contact_person, email, phone, address, gst_number, outstanding_balance) VALUES
(1, 'SUPP-0001', 'GlobalTech Distributors', 'Rajesh Khanna', 'sales@globaltechdist.in', '+91 11 4455 6677', 'Nehru Place, New Delhi', '07AABCG1122H1Z1', 0.00),
(2, 'SUPP-0002', 'ErgoCraft Furniture Co.', 'Meera Iyer', 'b2b@ergocraft.in', '+91 80 9988 7766', 'Peenya Industrial Area, Bengaluru', '29AABCE3344J1Z8', 0.00);

-- Expenses
INSERT IGNORE INTO expenses (id, title, category, amount, expense_date, payment_method, reference_no, description) VALUES
(1, 'Office Rent - Current Month', 'Rent & Utilities', 45000.00, CURDATE(), 'bank_transfer', 'TXN-RENT-001', 'Monthly office space lease'),
(2, 'Cloud & Server Infrastructure', 'IT & Software', 12500.00, CURDATE(), 'card', 'TXN-AWS-002', 'Production cloud hosting'),
(3, 'High-Speed Fiber Internet', 'Rent & Utilities', 4500.00, CURDATE(), 'upi', 'TXN-ISP-003', 'Dedicated 1Gbps office internet');

-- Notifications
INSERT IGNORE INTO notifications (id, target_role, type, title, message, is_read) VALUES
(1, 'Inventory Manager', 'low_stock', 'Low Stock Alert: ErgoMesh Pro Chair', 'Current stock (6) is below minimum level (10).', FALSE),
(2, 'Inventory Manager', 'low_stock', 'Low Stock Alert: Mechanical Wireless Keyboard', 'Current stock (4) is below minimum level (10).', FALSE),
(3, 'Super Admin', 'system', 'Welcome to Nexora ERP', 'System initialized and ready for operations.', FALSE);
