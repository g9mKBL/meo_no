# Đặc tả Chế độ Tournament — Mèo Nổ (50–200 người)

## 1. Kiến trúc & Hosting (Free, Không lag)
- **Frontend:** Host bản build tĩnh (`vite build` -> `dist`) trên **Cloudflare Pages** (miễn phí, không giới hạn băng thông, CDN gần Việt Nam).
- **Backend WebSocket:** **Cloudflare Workers + Durable Objects**
  - Mỗi bàn chơi (5–10 người + spectator của bàn đó) là **1 Durable Object** riêng.
  - Có **1 Tournament Coordinator (Durable Object tổng)** quản lý BXH chung, chia bàn và đồng bộ sự kiện toàn giải.

---

## 2. Thể thức & Luật chơi Tournament
- **Setup giải đấu:** Quản trò tự chỉnh số lượng bàn, số người/bàn (5–10 người), số vòng bảng, và số người vào Chung kết.
- **Tính điểm vòng bảng:** Tính theo vị trí sống sót (ví dụ bàn 5 người: chết đầu = 1 điểm, sống cuối cùng = 5 điểm).
- **Xáo trộn bàn (Shuffle):** Sau mỗi vòng bảng, hệ thống xáo trộn lại người chơi để gặp các đối thủ mới.
- **Xử lý lệch giờ giữa các bàn:**
  - Có **Turn Timer** (ví dụ 15–20s/lượt); hết giờ hệ thống tự rút bài.
  - Người chết sớm hoặc bàn xong sớm tự động chuyển thành **Spectator tạm thời** để xem các bàn đang đánh dở.
- **Tie-breaker (Hòa điểm):** Nếu hết vòng bảng có 2 người bằng điểm ở vị trí cuối cùng vào Chung kết, hệ thống **linh hoạt +1 slot Chung kết**.
- **Vé Vớt (Wildcard - Option):** Tùy chọn lấy Top điểm cao nhất + 1 vé vớt ngẫu nhiên (hoặc khán giả vote) từ nhóm bị loại.
- **Cơ chế "Hồi sinh 1 lần" (Second Chance - Option):** Nếu bật, người chết đầu tiên mỗi bàn ở vòng bảng có thể quay lại vòng sau với ít hơn 1 lá bài.
- **Chế độ Tăng Tốc (Sudden Death - Option):** Quản trò có thể bật/tắt trước giải (mặc định tắt) để giảm thời gian suy nghĩ xuống 10s/lượt khi trận Chung kết kéo dài.
- **Reconnect + Bot AI:** Nếu người chơi rớt mạng giữa trận, **Bot AI (`ai.js`)** tự động đánh thay trong 30–60 giây để giữ nhịp bàn; người chơi F5 vào lại sẽ cầm đúng bài cũ.

---

## 3. Quyền của Quản trò (Điều phối, không mất cân bằng)
Quản trò cũng tham gia chơi nên **không** có quyền xem bài người khác, đổi bài hay chỉnh điểm. Quyền chỉ gồm:
- **Trước giải:** Setup bàn/vòng/slot Chung kết, bật/tắt Turn Timer, bật/tắt "Khán giả được xem bài", bật/tắt Tăng Tốc, bật/tắt Hồi sinh.
- **Trong giải:** Bắt đầu vòng mới, Tạm dừng/Tiếp tục (Pause/Resume), Kick hoặc chuyển người AFK sang Spectator, gửi thông báo toàn giải (Broadcast Banner).

---

## 4. Khán giả (Spectator) & Cá cược (Betting)
- **Từ Lobby & Trong giải:** Có sẵn slot Spectator; khán giả tự do di chuyển giữa các bàn, chat riêng (người chơi không thấy).
- **Thả cảm xúc:** Giới hạn tốc độ (1 giây/lần); giới hạn số icon bay đồng thời trên màn hình người chơi để không che bài.
- **Đặt cược (tiền trong game):**
  - Người chơi thấy bảng tiền cược hiển thị riêng bên cạnh màn hình.
  - Khóa cược trước hoặc ngay đầu trận Chung kết.
- **Kèo cược chính & Kèo cược phụ (Side Bets):**
  - Cược người vô địch Chung kết.
  - Ai bị Mèo Nổ đầu tiên? Ai dùng Defuse đầu tiên? Ai bị Nope đầu tiên?
  - Ai giữ nhiều lá Defuse nhất?
  - **Kèo Đối đầu (1v1):** Giữa 2 người chơi, ai sống sót lâu hơn?
  - **Kèo Tài/Xỉu:** Tổng số lượt của trận Chung kết (trên/dưới N lượt), hoặc tổng số lá Nope được tung ra.
  - **Kèo Khoảnh khắc:** Có ai bị dính Attack cộng dồn (x4, x6) mà vẫn sống sót không?

---

## 5. Giao diện, Hiệu ứng & Hậu kỳ
- **Phòng chờ khởi động (Warm-up Mini-game):** Trong lúc đợi đủ người ở lobby, cho phép chơi thử với Bot hoặc bấm xả stress (clicker/thả emoji).
- **Đếm ngược 3-2-1 đồng bộ toàn giải:** Khi bắt đầu vòng mới, tất cả màn hình cùng đếm ngược rồi mới lật bàn.
- **Bảng xếp hạng & Mini-map BXH thu gọn:** BXH đồng bộ tất cả phòng; có thanh mini-map thu/phóng ở góc màn hình để người chơi liếc nhanh thứ hạng.
- **Live Feed (Bảng tin chiến sự):** Bảng nhỏ góc màn hình cập nhật nhanh các pha đáng chú ý (*"⚡ A vừa Nope C"*, *"💣 B vừa gài Mèo Nổ"*, *"💀 D đã nổ!"*).
- **Bục trao giải & Vinh danh:**
  - Animation bục Top 1–2–3 (xuất hiện lần lượt thứ 3 -> thứ 2 -> thứ 1 kèm cúp vô địch, đèn rọi, pháo hoa).
  - **Giải phụ vui:** *Vua Nhọ* (chết sớm/nổ nhiều nhất), *Thánh Gỡ Bom* (dùng nhiều Defuse nhất), *Kẻ Gây Rối* (dùng nhiều Attack/Nope/cướp bài nhất).
- **Thẻ Tổng Kết Giải (Shareable Summary Card):** Bảng tóm tắt đẹp cuối giải (Top 3 + Giải phụ + Thánh Dự thắng cược) để chụp màn hình chia sẻ.
- **Xuất file kết quả giải (Export JSON/CSV):** Cho phép Quản trò tải về toàn bộ kết quả các vòng và BXH.
- **Tái đấu nhanh (Rematch Tournament):** Nút giữ nguyên danh sách người chơi hiện tại để mở giải mới ngay lập tức.
