INSERT OR IGNORE INTO `role_group_permissions` (`role_group_id`, `permission`) VALUES
  ('system-manager', 'orders.read'), ('system-manager', 'orders.create'), ('system-manager', 'orders.update'),
  ('system-manager', 'sales.read'), ('system-manager', 'sales.create'), ('system-manager', 'sales.update'),
  ('system-manager', 'entities.read'), ('system-manager', 'entities.update'),
  ('system-admin', 'orders.read'), ('system-admin', 'orders.create'), ('system-admin', 'orders.update'), ('system-admin', 'orders.delete'),
  ('system-admin', 'sales.read'), ('system-admin', 'sales.create'), ('system-admin', 'sales.update'), ('system-admin', 'sales.delete'),
  ('system-admin', 'entities.read'), ('system-admin', 'entities.create'), ('system-admin', 'entities.update'), ('system-admin', 'entities.delete');
