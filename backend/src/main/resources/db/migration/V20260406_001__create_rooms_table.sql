create table if not exists rooms (
    id bigserial primary key,
    code varchar(50) not null unique,
    name varchar(150) not null,
    capacity integer not null,
    status varchar(30) not null default 'AVAILABLE',
    created_at timestamp with time zone not null default now(),
    updated_at timestamp with time zone not null default now()
);
