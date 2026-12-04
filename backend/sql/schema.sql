CREATE DATABASE IF NOT EXISTS store_operations
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE store_operations;

CREATE TABLE IF NOT EXISTS products (
    id INT UNSIGNED NOT NULL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(100) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    stock_quantity INT UNSIGNED NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_products_active_name (active, name),
    INDEX idx_products_active_stock (active, stock_quantity)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sales (
    id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
    sold_at DATETIME NOT NULL,
    data_source ENUM('sample', 'actual') NOT NULL,
    notes VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_sales_sold_at (sold_at),
    INDEX idx_sales_data_source (data_source)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sale_items (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    sale_id BIGINT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    quantity INT UNSIGNED NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    CONSTRAINT fk_sale_items_sale
        FOREIGN KEY (sale_id) REFERENCES sales (id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_sale_items_product
        FOREIGN KEY (product_id) REFERENCES products (id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    UNIQUE KEY uq_sale_product (sale_id, product_id),
    INDEX idx_sale_items_product (product_id)
) ENGINE=InnoDB;

INSERT IGNORE INTO products
    (id, name, category, price, stock_quantity, active)
VALUES
    (101, '4K Smart Television', 'Televisions', 42999.00, 12, TRUE),
    (102, 'Wireless Headphones', 'Audio', 2499.00, 4, TRUE),
    (103, 'Front Load Washing Machine', 'Appliances', 31990.00, 0, TRUE),
    (104, 'Android Smartphone', 'Mobiles', 18999.00, 25, TRUE),
    (105, 'Discontinued Laptop', 'Mobiles', 59999.00, 8, FALSE);

INSERT IGNORE INTO sales (id, sold_at, data_source, notes)
VALUES
    (5001, '2026-11-01 10:15:00', 'sample', 'Demo sales; not actual store records'),
    (5002, '2026-11-02 14:30:00', 'sample', 'Demo sales; not actual store records'),
    (5003, '2026-11-03 16:45:00', 'sample', 'Demo sales; not actual store records');

INSERT IGNORE INTO sale_items (sale_id, product_id, quantity, unit_price)
VALUES
    (5001, 101, 2, 42999.00),
    (5001, 102, 5, 2499.00),
    (5001, 103, 1, 31990.00),
    (5001, 104, 3, 18999.00),
    (5002, 101, 1, 42999.00),
    (5002, 102, 4, 2499.00),
    (5002, 104, 4, 18999.00),
    (5003, 101, 2, 42999.00),
    (5003, 102, 3, 2499.00),
    (5003, 104, 2, 18999.00),
    (5003, 105, 1, 59999.00);
