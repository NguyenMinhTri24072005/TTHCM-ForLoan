# Ôn thi Tư tưởng Hồ Chí Minh

Ứng dụng web ôn thi (React + Tailwind CSS v4, không backend, trạng thái lưu trong `localStorage`).

## Chạy

```powershell
npm install
npm run dev      # http://localhost:5173
npm run build    # bản production trong dist/
npm run lint
```

## 3 tab

1. **Ôn tập** – chọn phạm vi (tất cả hoặc từng Chương 1–6), bật/tắt trộn ngẫu nhiên, gồm hay không 40 câu của đề thi tham khảo (đã xếp vào chương), hoặc chỉ câu về con số và mốc thời gian. Trả lời xong biết ngay đúng/sai, kèm giải thích, mẹo nhớ và chú thích chương. Nút **Thoát** về trang Ôn tập (giữ phiên để tiếp tục); **ma trận câu hỏi** đóng/mở để xem đang ở câu nào và nhảy tới câu bất kỳ (nút Trước, phím ←). Phím `1–4` chọn, `Enter`/`Space` qua câu. Ôn tập không lưu vào Câu sai.
2. **Thi thử** – 40 câu / 50 phút: đề tham khảo (`pastExam.json`) hoặc đề ngẫu nhiên, ma trận 40 câu đóng/mở (nhảy câu, đánh dấu câu cần xem lại), nộp bài chấm thang 10, xem lại chi tiết. Bài đang làm được lưu, hết giờ tự nộp.
3. **Câu sai** – lưu kết quả từng lần thi thử kèm các câu sai/bỏ trống; xem lại, ôn lại các câu đó, xóa từng lần hoặc xóa tất cả; Export/Import JSON.

## Dữ liệu

- `src/data/questions.json` – 126 câu (sinh bởi `scripts/merge_and_validate.py` từ `raw_docs/chuong_*.json`, giải thích lấy từ `scripts/explanations_batch*.json`).
- `src/data/pastExam.json` – đề tham khảo 40 câu (mỗi câu có chương, loại, giải thích, trạng thái kiểm chứng; sinh bởi `scripts/enrich_past_exam.py`).
- `raw_docs/bang_doi_chieu_dap_an.md` – các điểm đề cương lệch Giáo trình 2021 để quyết định giữ hay sửa.
- Kiểm định: `.venv/Scripts/python.exe -I -X utf8 scripts/merge_and_validate.py`.
