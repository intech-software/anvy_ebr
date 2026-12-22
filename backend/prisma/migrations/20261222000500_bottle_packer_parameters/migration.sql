ALTER TABLE production_order_equipment_parameters
  MODIFY COLUMN equipment_type ENUM('TABLET_PRESS', 'BLISTER_PACKER', 'FILM_COATER', 'BAG_PACKER', 'BOTTLE_PACKER') NOT NULL;
