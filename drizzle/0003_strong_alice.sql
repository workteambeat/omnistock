CREATE INDEX "alerts_org_type_ack_created_idx" ON "alerts" USING btree ("org_id","type","acknowledged","created_at");--> statement-breakpoint
CREATE INDEX "movements_org_ref_idx" ON "movements" USING btree ("org_id","reference_type","reference_id");--> statement-breakpoint
CREATE INDEX "movements_org_created_idx" ON "movements" USING btree ("org_id","created_at");--> statement-breakpoint
CREATE INDEX "products_org_status_idx" ON "products" USING btree ("org_id","status");--> statement-breakpoint
CREATE INDEX "poi_org_order_product_idx" ON "purchase_order_items" USING btree ("org_id","order_id","product_id");--> statement-breakpoint
CREATE INDEX "soi_org_order_product_idx" ON "sales_order_items" USING btree ("org_id","order_id","product_id");--> statement-breakpoint
CREATE INDEX "stock_org_product_wh_idx" ON "stock_balances" USING btree ("org_id","product_id","warehouse_id");--> statement-breakpoint
CREATE INDEX "stock_org_wh_qty_idx" ON "stock_balances" USING btree ("org_id","warehouse_id","quantity");