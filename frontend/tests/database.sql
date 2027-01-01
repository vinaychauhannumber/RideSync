-- Run only in a disposable Postgres instance with AWS-style auth roles.
-- Everything, including fixture users, rolls back at the end.
begin;
insert into auth."user" (id) values ('driver'),('passenger'),('stranger'),('admin');
insert into public.profiles(id,full_name,role) values
  ('driver','Driver','driver'),('passenger','Passenger','passenger'),
  ('stranger','Stranger','passenger'),('admin','Admin','admin');
set local role authenticated;
select set_config('request.jwt.claim.sub','driver',true);
insert into public.rides(id,driver_id,source,destination,pickup_location,drop_location,departure_date,departure_time,
  total_seats,available_seats,price_per_seat,vehicle_type,vehicle_number,instant_booking)
values ('00000000-0000-4000-8000-000000000001','driver','A','B','A','B',current_date+1,'09:00',2,2,10,'car','TEST',true);
insert into public.ride_tracking_sessions(ride_id) values ('00000000-0000-4000-8000-000000000001');
select set_config('request.jwt.claim.sub','passenger',true);
insert into public.ride_bookings(id,ride_id,passenger_id,seats_booked,status)
values ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001','passenger',2,'accepted');
do $$ begin
 if (select available_seats from public.rides limit 1) <> 0 then raise exception 'Seat allocation failed'; end if;
 if (select driver_id from public.ride_bookings limit 1) <> 'driver' then raise exception 'Driver was not derived'; end if;
 begin
   update public.profiles set role='admin' where id='passenger';
   raise exception 'Self-promotion unexpectedly succeeded';
 exception when insufficient_privilege then null; end;
 begin
   perform public.set_profile_verification('passenger',true);
   raise exception 'Non-admin verification unexpectedly succeeded';
 exception when insufficient_privilege then null; end;
 begin
   update public.ride_bookings set status='completed';
   raise exception 'Passenger completed a ride';
 exception when raise_exception then
   if sqlerrm <> 'Only the driver can change booking status' then raise; end if;
 end;
end $$;
insert into public.conversations(id,ride_id,driver_id,passenger_id) values
('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001','driver','passenger');
insert into public.messages(conversation_id,sender_id,message) values
('00000000-0000-4000-8000-000000000003','passenger','Hello');
insert into public.live_locations(ride_id,user_id,latitude,longitude) values
('00000000-0000-4000-8000-000000000001','passenger',28,77);
select set_config('request.jwt.claim.sub','stranger',true);
do $$ begin
 if exists(select 1 from public.ride_bookings) or exists(select 1 from public.messages)
   or exists(select 1 from public.live_locations) or exists(select 1 from public.conversations)
   or exists(select 1 from public.ride_tracking_sessions) then raise exception 'Private rows leaked'; end if;
 begin
   insert into public.ride_bookings(ride_id,passenger_id,seats_booked,status)
   values ('00000000-0000-4000-8000-000000000001','stranger',1,'accepted');
   raise exception 'Overbooking unexpectedly succeeded';
 exception when raise_exception then
   if sqlerrm <> 'Not enough seats available' then raise; end if;
 end;
 begin
   insert into public.messages(conversation_id,sender_id,message) values
   ('00000000-0000-4000-8000-000000000003','stranger','Unauthorized');
   raise exception 'Unauthorized chat insert succeeded';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','driver',true);
select public.set_tracking_status('00000000-0000-4000-8000-000000000001','active');
select public.set_tracking_status('00000000-0000-4000-8000-000000000001','completed');
do $$ begin
 if (select available_seats from public.rides limit 1) <> 0 then raise exception 'Completion returned reserved seats'; end if;
end $$;
select set_config('request.jwt.claim.sub','admin',true);
select public.set_profile_verification('driver',true);
do $$ begin
 if not (select is_verified from public.profiles where id='driver') then raise exception 'Admin verification failed'; end if;
end $$;
reset role;
rollback;
