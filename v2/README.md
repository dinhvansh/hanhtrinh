# Kenny World — Web MVP

Chạy `python -m http.server 8000` ở thư mục repo, rồi mở `/` hoặc `/v2/`. Mở `/index.html?legacy` để chơi V1. Không cần backend hay bước build cho game tĩnh.

Desktop: WASD hoặc mũi tên để đi, Shift chạy, Space nhảy, giữ chuột phải và kéo để xoay, cuộn để thu phóng, R đặt lại góc camera, E tương tác, Q gọi Phoenix, F hướng camera về trạm, M bản đồ, J nhật ký, Esc tạm dừng. Chọn **Xem Kenny** trong menu tạm dừng.

Mobile Web: ưu tiên màn ngang. Kéo joystick bên trái để đi, vuốt vùng trống bên phải để xoay camera. Các nút phải hỗ trợ nhảy, chạy, gọi Phoenix và tương tác khi đến gần trạm. Có thể giữ joystick và vuốt hoặc nhảy đồng thời.

Quest Cầu Vồng gồm mô phỏng ánh sáng, hai câu hỏi, một sao và huy hiệu. Chơi lại không cộng trùng. Tiến trình, biệt danh, ngôn ngữ và cài đặt được lưu trên trình duyệt.

Kenny tăng và giảm tốc trong một khoảng ngắn khi bấm hoặc nhả phím. Camera xoay mượt theo chuột, theo độ cao khi nhảy và từ từ lùi ra sau vật cản. Suối có gợn sáng chuyển động, cánh cối xay quay và có các hạt sáng nhẹ. Các hiệu ứng môi trường tôn trọng cài đặt giảm chuyển động của thiết bị.

Khi quay lại game sau lần đầu nhận sao, Kenny nhìn về phía camera để người chơi thấy nụ cười. Đi hoặc nhảy kết thúc động tác ngay. Cài đặt giảm chuyển động tắt phần xoay người này.

Môi trường dùng `storybook/Millstream.glb` từ scene Blender với địa hình, suối, cầu, cối xay, nhà, cây và hoa. Kenny dùng `storybook/kenny-soft-smile-meshy-web.glb` với nụ cười nhẹ có sẵn trên lưới Meshy và rig Mixamo chuyển từ model trước để đứng, đi, chạy và nhảy. Phoenix dùng `storybook/phoenix-meshy-web.glb` và clip Hover. Model dựng bằng code là phương án dự phòng khi GLB không tải được. Nguồn asset ở `storybook/CREDITS.md` và `art-slice/sources.json`.

Chạy `node v2/tools/build.mjs` để kiểm tra cú pháp và tạo thư mục Web tĩnh trong `qa-output/`. Xem cách chạy bộ kiểm thử, kết quả playtest và các giới hạn đã xác minh trong [báo cáo gameplay](../docs/gameplay/game-feel-playtest.md).
