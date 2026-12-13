-- Store login accounts separately from farmer records and keep password hashes only.
CREATE TABLE IF NOT EXISTS users (
  user_id INT NOT NULL AUTO_INCREMENT,
  phone VARCHAR(32) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('farmer', 'clerk', 'manager') NOT NULL,
  farmer_id INT NULL,
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_users_phone (phone),
  KEY idx_users_farmer_id (farmer_id),
  CONSTRAINT fk_users_farmer
    FOREIGN KEY (farmer_id)
    REFERENCES farmers (farmer_id)
    ON DELETE CASCADE
) ENGINE=InnoDB;
