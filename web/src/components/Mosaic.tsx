/**
 * Tấm khảm 126 ô: mỗi ô là một xã, phường của Hà Nội (51 phường trước, 75 xã sau),
 * xếp 14 cột × 9 hàng. Dấu nhận diện của hệ thống, dùng ở trang đăng nhập.
 */
const COLS = 14;
const PHUONG = 51;
const TOTAL = 126;

export function Mosaic({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${COLS * 10 - 2} ${(TOTAL / COLS) * 10 - 2}`}
      className={className}
      role="img"
      aria-label="126 ô tượng trưng cho 51 phường và 75 xã của Thủ đô"
    >
      {Array.from({ length: TOTAL }, (_, i) => {
        const col = i % COLS;
        const row = Math.floor(i / COLS);
        const phuong = i < PHUONG;
        return (
          <rect
            key={i}
            className="tile"
            x={col * 10}
            y={row * 10}
            width={8}
            height={8}
            rx={1.6}
            fill={phuong ? "#bfe3dc" : "#5fa79d"}
            style={
              {
                "--tile-base": phuong ? 0.9 : 0.55,
                "--tile-delay": `${(col + row) * 45}ms`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </svg>
  );
}
