-- Đảo ngược migration 20261129000001_khoi_tao_dang_nhap.sql
-- CẢNH BÁO: XOÁ VĨNH VIỄN tài khoản, phiên và nhật ký. Chỉ chạy khi CSDL chưa có dữ liệu thật.
-- Nếu đã có dữ liệu: sao lưu trước bằng
--   pg_dump "$SUPABASE_DB_URL" --data-only -t units -t users -t audit_log -t settings > sao-luu.sql
drop table if exists rate_limits;
drop table if exists settings;
drop table if exists audit_log;
drop table if exists sessions;
drop table if exists users;
drop table if exists units;
