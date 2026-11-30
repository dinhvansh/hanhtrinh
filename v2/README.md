# Kenny World — Web MVP

Chạy `python -m http.server 8000` ở thư mục repo, rồi mở `/` hoặc `/v2/`. Mở `/index.html?legacy` để chơi V1. Không cần backend hay bước build cho game tĩnh.

Điều khiển: WASD hoặc phím mũi tên để đi, Space để nhảy, kéo chuột để xoay camera, E để tương tác gần pha lê. Phoenix có nút dẫn đường. Quest Cầu Vồng gồm mô phỏng ánh sáng, hai câu hỏi, một sao và huy hiệu; chơi lại không cộng trùng. Tiến trình và biệt danh lưu trên trình duyệt. Tiếng Việt và tiếng Anh dùng chung quy tắc quest.

Kenny tăng và giảm tốc trong một khoảng ngắn khi bấm hoặc nhả phím. Camera xoay mượt theo chuột, theo độ cao khi nhảy và từ từ lùi ra sau vật cản. Suối có gợn sáng chuyển động, cánh cối xay quay và có các hạt sáng nhẹ. Các hiệu ứng môi trường tôn trọng cài đặt giảm chuyển động của thiết bị.

Khi quay lại game sau lần đầu nhận sao, Kenny nhìn về phía camera để người chơi thấy nụ cười. Đi hoặc nhảy kết thúc động tác ngay. Cài đặt giảm chuyển động tắt phần xoay người này.

Môi trường dùng `storybook/Millstream.glb` từ scene Blender với địa hình, suối, cầu, cối xay, nhà, cây và hoa. Kenny dùng `storybook/kenny-soft-smile-meshy-web.glb` với nụ cười nhẹ có sẵn trên lưới Meshy và rig Mixamo chuyển từ model trước để đứng, đi, chạy và nhảy. Phoenix dùng `storybook/phoenix-meshy-web.glb` và clip Hover. Model dựng bằng code là phương án dự phòng khi GLB không tải được. Nguồn asset ở `storybook/CREDITS.md` và `art-slice/sources.json`.

Đã qua smoke test trình duyệt 11/11 trên Web: tải cảnh GLB và cả hai model Meshy, di chuyển/nhảy, kéo camera, nhận thưởng, biểu cảm sau khi nhận sao, chơi lại, lưu tiến trình, đổi ngôn ngữ và điều khiển chạm sẵn có. Cần đo FPS trên thiết bị có GPU và duyệt nghệ thuật lần cuối trước khi phát hành. Android, iOS và đóng gói mobile nằm ngoài phạm vi hiện tại.
