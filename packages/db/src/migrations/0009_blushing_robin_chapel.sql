ALTER TABLE `bank_statement_entry` ADD `is_internal` integer DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE `bank_statement_entry`
SET `is_internal` = 1
WHERE lower(coalesce(`purpose`, '')) LIKE '%transfer between own accounts%'
   OR lower(coalesce(`purpose`, '')) LIKE '%pervedimas tarp savo sąskaitų%'
   OR EXISTS (
     SELECT 1
     FROM `bank_account`
     WHERE `bank_account`.`id` = `bank_statement_entry`.`bank_account_id`
       AND replace(upper(coalesce(`bank_statement_entry`.`purpose`, '')), ' ', '')
         LIKE '%' || replace(upper(`bank_account`.`iban`), ' ', '') || '%'
   );
