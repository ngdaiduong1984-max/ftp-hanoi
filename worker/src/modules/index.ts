import type { ApiModule } from "../lib/env";
import { authModule } from "./auth/routes";

/**
 * Danh sách mô-đun API. Mỗi ticket thêm một dòng; giữ mỗi mô-đun trong thư mục riêng
 * để các nhánh làm song song ít đụng nhau.
 */
export const modules: ApiModule[] = [authModule];
