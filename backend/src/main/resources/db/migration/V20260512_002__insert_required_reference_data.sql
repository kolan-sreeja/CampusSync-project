insert into roles (code, name, description)
values
    ('STUDENT', 'Sinh viên', 'Người dùng tạo và theo dõi yêu cầu đặt phòng'),
    ('ADMIN', 'Quản trị viên', 'Người dùng quản lý phòng và duyệt yêu cầu')
on conflict (code) do update
set name = excluded.name,
    description = excluded.description,
    updated_at = now();

insert into room_types (code, name, description)
values
    ('CLASSROOM', 'Phòng học', 'Phòng học tiêu chuẩn cho lớp học và nhóm học tập'),
    ('MEETING_ROOM', 'Phòng họp', 'Phòng họp nhỏ cho nhóm học tập hoặc câu lạc bộ'),
    ('PRESENTATION_ROOM', 'Hội trường', 'Phòng sức chứa lớn cho sự kiện, thuyết trình'),
    ('LAB_ROOM', 'Phòng lab', 'Phòng thực hành có máy tính và thiết bị chuyên dụng')
on conflict (code) do update
set name = excluded.name,
    description = excluded.description,
    updated_at = now();
