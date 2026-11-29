/** Nạp dữ liệu mẫu (giả) vào CSDL máy phát triển: npm run seed --workspace worker */
import { join } from "node:path";
import { createPgliteDb } from "../src/db/pglite";
import { DEV_PASSWORD, seedDevData } from "./seed";

const { db, pg } = await createPgliteDb(join(import.meta.dirname, "../.dev-db"));
await seedDevData(db);
await pg.close();
console.log(`Đã nạp dữ liệu mẫu. Mật khẩu chung của tài khoản mẫu: ${DEV_PASSWORD}`);
