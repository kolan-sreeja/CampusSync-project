alter table rooms add column if not exists building varchar(100);
alter table rooms add column if not exists floor varchar(50);
alter table rooms add column if not exists area_square_meters integer;
alter table rooms add column if not exists equipment varchar(500);
