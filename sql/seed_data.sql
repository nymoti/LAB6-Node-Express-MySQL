-- données de test
USE lab_product;
SET NAMES utf8mb4;

INSERT INTO categories (name) VALUES
    ('Informatique'),
    ('Accessoires'),
    ('Audio');

INSERT INTO products (name, price, category_id) VALUES
    ('Ordinateur portable', 899.99, 1),
    ('Écran 24 pouces', 159.00, 1),
    ('Souris sans fil', 19.90, 2),
    ('Clavier mécanique', 49.99, 2),
    ('Casque audio', 89.90, 3);
