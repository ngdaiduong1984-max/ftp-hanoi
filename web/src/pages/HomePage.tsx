import { Construction } from "lucide-react";
import { ROLE_LABEL, unitTitle, useSession } from "../lib/session";

export function HomePage() {
  const { me } = useSession();
  if (!me) return null;
  return (
    <div className="px-6 py-10 sm:px-10">
      <h1 className="text-[26px] font-semibold tracking-[-0.01em]">Xin chào, {me.fullName}</h1>
      <p className="mt-2 text-[15px] text-ink-2">
        {ROLE_LABEL[me.role]}, {unitTitle(me.unit)}.
      </p>
    </div>
  );
}

/** Trang tạm cho các mục trên thanh bên chưa xây dựng xong. */
export function ComingSoon({ title }: { title: string }) {
  return (
    <div className="px-6 py-10 sm:px-10">
      <h1 className="text-[26px] font-semibold tracking-[-0.01em]">{title}</h1>
      <div className="mt-8 flex max-w-lg items-start gap-4 rounded-xl border border-dashed border-line p-6">
        <Construction className="mt-0.5 size-5 shrink-0 text-ink-3" aria-hidden />
        <p className="text-[15px] leading-relaxed text-ink-2">
          Chức năng này đang được xây dựng và sẽ có trong các bản cập nhật tới.
        </p>
      </div>
    </div>
  );
}
