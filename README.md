# Ôn thi Tư tưởng Hồ Chí Minh

Ứng dụng web ôn thi (React + Tailwind CSS v4, không backend, toàn bộ tiến độ lưu trong `localStorage`).

## Chạy

```powershell
npm install
npm run dev      # http://localhost:5173
npm run build    # bản production trong dist/
npm run lint
```

## 4 chế độ

1. **Lật thẻ** – trắc nghiệm theo chương 1–6, đáp án A–D xáo trộn (Fisher–Yates), chọn xong hiện ngay xanh/đỏ + giải thích + mẹo nhớ. Phím `1–4` chọn, `Enter`/`Space` qua câu.
2. **Số & Mốc** – chỉ các câu `type` là `number` hoặc `timeline`.
3. **Thi thử** – 40 câu / 50 phút: đề tham khảo (`pastExam.json`) hoặc đề ngẫu nhiên, lưới 40 câu, nộp bài chấm thang 10, xem lại câu sai. Bài thi đang làm được lưu, hết giờ tự nộp.
4. **Câu sai** – kho câu hay sai (từ luyện tập lẫn thi thử), đúng liên tiếp 2 lần thì được gỡ. Export/Import JSON tiến độ.

## Dữ liệu

- `src/data/questions.json` – 126 câu (sinh bởi `scripts/merge_and_validate.py` từ `raw_docs/chuong_*.json`).
- `src/data/pastExam.json` – đề tham khảo 40 câu.
- Kiểm định cả hai file: `.venv/Scripts/python.exe -I -X utf8 scripts/merge_and_validate.py`.
