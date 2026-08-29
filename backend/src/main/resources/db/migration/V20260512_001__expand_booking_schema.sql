create table if not exists roles (
    id bigserial primary key,
    code varchar(30) not null unique,
    name varchar(100) not null,
    description varchar(255),
    created_at timestamp with time zone not null default now(),
    updated_at timestamp with time zone not null default now(),
    constraint chk_roles_code check (code in ('STUDENT', 'ADMIN'))
);

create table if not exists users (
    id bigserial primary key,
    role_id bigint not null references roles(id),
    student_code varchar(50) unique,
    full_name varchar(150) not null,
    email varchar(150) not null unique,
    password_hash varchar(255) not null,
    phone varchar(30),
    active boolean not null default true,
    created_at timestamp with time zone not null default now(),
    updated_at timestamp with time zone not null default now()
);

create table if not exists room_types (
    id bigserial primary key,
    code varchar(50) not null unique,
    name varchar(100) not null,
    description varchar(255),
    created_at timestamp with time zone not null default now(),
    updated_at timestamp with time zone not null default now()
);

insert into room_types (code, name, description)
values ('CLASSROOM', 'Phong hoc', 'Phong hoc tieu chuan')
on conflict (code) do nothing;

alter table rooms
    add column if not exists room_type_id bigint,
    add column if not exists location varchar(150),
    add column if not exists description varchar(500);

update rooms
set room_type_id = (select id from room_types where code = 'CLASSROOM')
where room_type_id is null;

alter table rooms
    alter column room_type_id set not null;

do $$
begin
    if not exists (
        select 1 from pg_constraint where conname = 'fk_rooms_room_type'
    ) then
        alter table rooms
            add constraint fk_rooms_room_type foreign key (room_type_id) references room_types(id);
    end if;

    if not exists (
        select 1 from pg_constraint where conname = 'chk_rooms_capacity_positive'
    ) then
        alter table rooms
            add constraint chk_rooms_capacity_positive check (capacity > 0);
    end if;

    if not exists (
        select 1 from pg_constraint where conname = 'chk_rooms_status'
    ) then
        alter table rooms
            add constraint chk_rooms_status check (status in ('AVAILABLE', 'MAINTENANCE', 'INACTIVE'));
    end if;
end $$;

create table if not exists bookings (
    id bigserial primary key,
    booking_code varchar(50) not null unique,
    requester_id bigint not null references users(id),
    room_id bigint not null references rooms(id),
    booking_for varchar(30) not null default 'INDIVIDUAL',
    group_name varchar(150),
    attendee_count integer not null,
    title varchar(150) not null,
    purpose varchar(1000) not null,
    start_time timestamp with time zone not null,
    end_time timestamp with time zone not null,
    status varchar(30) not null default 'PENDING',
    decided_by bigint references users(id),
    decided_at timestamp with time zone,
    rejection_reason varchar(1000),
    cancelled_by bigint references users(id),
    cancelled_at timestamp with time zone,
    cancellation_reason varchar(1000),
    created_at timestamp with time zone not null default now(),
    updated_at timestamp with time zone not null default now(),
    constraint chk_bookings_booking_for check (booking_for in ('INDIVIDUAL', 'STUDY_GROUP', 'CLUB')),
    constraint chk_bookings_status check (status in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')),
    constraint chk_bookings_attendee_count_positive check (attendee_count > 0),
    constraint chk_bookings_time_range check (end_time > start_time)
);

create table if not exists booking_status_history (
    id bigserial primary key,
    booking_id bigint not null references bookings(id) on delete cascade,
    from_status varchar(30),
    to_status varchar(30) not null,
    changed_by bigint references users(id),
    reason varchar(1000),
    created_at timestamp with time zone not null default now(),
    constraint chk_booking_history_from_status check (
        from_status is null or from_status in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')
    ),
    constraint chk_booking_history_to_status check (to_status in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'))
);

create table if not exists notifications (
    id bigserial primary key,
    user_id bigint not null references users(id) on delete cascade,
    booking_id bigint references bookings(id) on delete set null,
    title varchar(150) not null,
    message varchar(1000) not null,
    is_read boolean not null default false,
    read_at timestamp with time zone,
    created_at timestamp with time zone not null default now()
);

create index if not exists idx_users_role_id on users(role_id);
create index if not exists idx_users_email on users(email);
create index if not exists idx_users_student_code on users(student_code);
create index if not exists idx_rooms_room_type_id on rooms(room_type_id);
create index if not exists idx_rooms_status on rooms(status);
create index if not exists idx_rooms_capacity on rooms(capacity);
create index if not exists idx_rooms_status_capacity on rooms(status, capacity);
create index if not exists idx_bookings_booking_code on bookings(booking_code);
create index if not exists idx_bookings_requester_id on bookings(requester_id);
create index if not exists idx_bookings_room_id on bookings(room_id);
create index if not exists idx_bookings_status on bookings(status);
create index if not exists idx_bookings_room_time on bookings(room_id, start_time, end_time);
create index if not exists idx_bookings_requester_status_time on bookings(requester_id, status, start_time);
create index if not exists idx_booking_status_history_booking_id on booking_status_history(booking_id);
create index if not exists idx_notifications_user_id on notifications(user_id);
create index if not exists idx_notifications_booking_id on notifications(booking_id);
